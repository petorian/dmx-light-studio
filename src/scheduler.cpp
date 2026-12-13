#include "scheduler.h"
#include "scheduler_model.h"
#include "scheduler_json.h"
#include "studio.h"
#include "studio_json.h"
#include "control.h"
#include "network.h"
#include <Arduino.h>
#include <LittleFS.h>
#include <esp_sntp.h>
#include <esp_timer.h>
#include <sys/time.h>
#include <ctime>

namespace {
struct Record { uint32_t magic=0x53434801; schedule::Plan plan{}; uint8_t outcome=0; } record;
schedule::Timer timer;
unsigned activeShow=0;
bool disk=false;
bool fault=false;
uint64_t lastEdit=0;
uint32_t revision=0;
std::string outcome="idle";
portMUX_TYPE clockMux=portMUX_INITIALIZER_UNLOCKED;
schedule::ClockSync clockSync;
constexpr char amsterdamTz[]="CET-1CEST,M3.5.0,M10.5.0/3";
uint64_t monotonic() { return uint64_t(esp_timer_get_time()/1000); }
int64_t utcMs() { timeval value{}; gettimeofday(&value,nullptr); return int64_t(value.tv_sec)*1000+value.tv_usec/1000; }
void synced(timeval*) {
  const auto now=monotonic();
  portENTER_CRITICAL(&clockMux); clockSync.mark(schedule::ClockSource::Ntp,now); portEXIT_CRITICAL(&clockMux);
}
bool clockEditable(){const auto mode=control::engine().mode;return schedule::canSyncClock(record.plan.armed,timer.active,mode==control::Mode::Playback||mode==control::Mode::Scheduled);}
bool clockStatus(uint64_t now,int64_t utc,uint64_t& age,bool& known,schedule::ClockSource* source=nullptr) {
  portENTER_CRITICAL(&clockMux);const auto snapshot=clockSync;portEXIT_CRITICAL(&clockMux);
  age=snapshot.age(now);known=snapshot.known();if(source)*source=snapshot.source;return snapshot.fresh(now,utc);
}

uint32_t checksum(const Record& value) {
  uint32_t hash=2166136261u; const auto* bytes=reinterpret_cast<const uint8_t*>(&value);
  for (size_t i=0;i<sizeof(value);++i) hash=(hash^bytes[i])*16777619u;
  return hash;
}
bool valid(const Record& value) {
  const auto& p=value.plan;
  return value.magic==0x53434801 && value.outcome<=7 && p.show<studio::showCount+studio::sequenceCount && p.duration>=1 && p.duration<=57600 && (p.show>=studio::showCount||p.duration<=3600) &&
    (p.target==0 || (p.target>=schedule::earliest && p.target<schedule::latest)) && p.consumedThrough>=0 && p.consumedThrough<schedule::latest &&
    (!p.armed || p.target>p.consumedThrough);
}
bool persist(const Record& next) {
  if (!disk) return false;
  auto file=LittleFS.open("/schedule.tmp","w"); const auto hash=checksum(next);
  bool ok=file && file.write(reinterpret_cast<const uint8_t*>(&next),sizeof(next))==sizeof(next) &&
    file.write(reinterpret_cast<const uint8_t*>(&hash),sizeof(hash))==sizeof(hash);
  file.flush(); file.close();
  if (ok) ok=LittleFS.rename("/schedule.tmp","/schedule.bin");
  if (ok) { record=next; ++revision; } return ok;
}
const char* resultName(unsigned code) {
  const char* names[]={"idle","armed","consumed","missed","untrusted","blocked","stopped","storage_error"};
  return code<8?names[code]:"idle";
}
bool showReady(unsigned index){const auto& lib=studio::library();if(!studio::saved()||!studio::valid(lib))return false;if(index>=studio::showCount)return index<studio::showCount+studio::sequenceCount&&studio::sequenceValid(lib,lib.sequences[index-studio::showCount]);return lib.shows[index].used&&studio::showValid(lib,lib.shows[index]);}
void zeroOutput() {
  studio::cancel(); auto& e=control::engine(); e.setMode(control::Mode::Manual,millis()); e.manual.fill(0);
}
void waitOutput() {
  studio::cancel(); auto& e=control::engine(); e.setMode(control::Mode::Scheduled,millis()); e.playback.fill(0);
}
bool launch(unsigned show,uint32_t duration,uint64_t now,bool testing=false) {
  if (!showReady(show) || control::engine().blackout || !studio::timedStart(show,millis())) return false;
  activeShow=show; timer.start(now,duration,0,testing); return true;
}
std::string localText(int64_t epoch,bool input=false) {
  if (epoch<schedule::earliest || epoch>=schedule::latest) return "";
  const time_t stamp=time_t(epoch); tm local{}; localtime_r(&stamp,&local); char text[40];
  strftime(text,sizeof(text),input?"%Y-%m-%dT%H:%M:%S":"%d-%m-%Y %H:%M:%S %Z",&local); return text;
}
int64_t newYear(int64_t epoch) {
  if (epoch<schedule::earliest || epoch>=schedule::latest) return 0;
  const time_t stamp=time_t(epoch); tm local{}; localtime_r(&stamp,&local);
  char text[24]; std::snprintf(text,sizeof(text),"%04d-01-01T00:00:00",local.tm_year+1901);
  int64_t target=0; schedule::localToUtc(text,target); return target;
}
}
namespace scheduler {
const schedule::Plan& plan() { return record.plan; }
bool restorePlan(const schedule::Plan& value) {
  Record next{}; next.plan=value; next.plan.armed=false; next.outcome=0;
  if (!valid(next)) return false;
  // Used before scheduler startup, so mount status is checked by the restore coordinator.
  auto file=LittleFS.open("/schedule.tmp","w"); const auto hash=checksum(next);
  bool ok=file && file.write(reinterpret_cast<const uint8_t*>(&next),sizeof(next))==sizeof(next) && file.write(reinterpret_cast<const uint8_t*>(&hash),sizeof(hash))==sizeof(hash);
  file.flush(); file.close(); return ok && LittleFS.rename("/schedule.tmp","/schedule.bin");
}
void begin() {
  portENTER_CRITICAL(&clockMux);clockSync=schedule::ClockSync{};portEXIT_CRITICAL(&clockMux);
  disk=LittleFS.begin(false);
  if (disk) {
    auto file=LittleFS.open("/schedule.bin","r"); Record next{}; uint32_t hash=0;
    if (file && file.size()==sizeof(next)+sizeof(hash) && file.read(reinterpret_cast<uint8_t*>(&next),sizeof(next))==sizeof(next) &&
        file.read(reinterpret_cast<uint8_t*>(&hash),sizeof(hash))==sizeof(hash) && checksum(next)==hash && valid(next)) record=next;
    file.close();
  }
  outcome=resultName(record.outcome);
  if (record.plan.armed) waitOutput();
  sntp_set_time_sync_notification_cb(synced);
  configTzTime(amsterdamTz,"pool.ntp.org","time.cloudflare.com","time.google.com");
}
uint32_t deadline(){if(!timer.active||timer.waiting)return 0;const auto now=monotonic();return millis()+uint32_t(timer.stopAt>now?timer.stopAt-now:0);}
bool locked() { return record.plan.armed || timer.active; }
bool release() {
  if (record.plan.armed) {
    auto next=record; next.plan.armed=false; next.outcome=6;
    if (!persist(next)) { outcome="storage_error"; return false; }
  }
  if (timer.active || control::engine().mode==control::Mode::Scheduled) { timer.stop(); zeroOutput(); outcome="stopped"; }
  fault=false;
  return true;
}
void update() {
  if (fault) return;
  const auto mono=monotonic(); const auto utc=utcMs(); uint64_t age=0; bool known=false;
  const bool trusted=clockStatus(mono,utc,age,known);
  if (timer.finished(mono)) { timer.stop(); zeroOutput(); outcome="complete"; }
  else if (timer.ready(mono)) {
    const uint64_t stop=timer.stopAt;
    if (!showReady(activeShow) || control::engine().blackout || !studio::timedStart(activeShow,millis())) {
      timer.stop(); zeroOutput(); outcome="blocked";
    } else { timer.waiting=false; timer.stopAt=stop; outcome="test_running"; }
  }
  if (!record.plan.armed || !known) return;
  const auto action=schedule::due(record.plan,utc,trusted);
  if (action==schedule::Due::None) return;
  auto next=record; next.plan.armed=false;
  next.plan.consumedThrough=std::max(next.plan.consumedThrough,next.plan.target);
  next.outcome=action==schedule::Due::Missed?3:action==schedule::Due::Untrusted?4:
    control::engine().blackout || !showReady(next.plan.show)?5:2;
  // Commit consumption before sending any scheduled light. Failure never retries output.
  if (!persist(next)) { fault=true; outcome="storage_error"; timer.stop(); waitOutput(); return; }
  outcome=resultName(next.outcome);
  if (next.outcome==2 && launch(next.plan.show,next.plan.duration,monotonic())) outcome="running";
  else zeroOutput();
}
std::string status() {
  const auto mono=monotonic(); const auto utc=utcMs(); uint64_t age=0; bool known=false;
  schedule::ClockSource source;const bool trusted=clockStatus(mono,utc,age,known,&source);
  const int64_t epoch=known?utc/1000:0;
  const auto year=newYear(epoch);
  DynamicJsonDocument doc(2048);
  doc["clockSource"]=schedule::clockSourceName(source);doc["canSyncClock"]=clockEditable();
  doc["revision"]=revision; doc["trusted"]=trusted; doc["synced"]=known; doc["syncAge"]=age/1000;
  doc["utcMs"]=known?utc:0; doc["local"]=localText(epoch); doc["timezone"]="Europe/Amsterdam";
  doc["newYear"]=year; doc["newYearDate"]=year?localText(year,true):"";
  doc["target"]=record.plan.target; doc["date"]=localText(record.plan.target,true); doc["duration"]=record.plan.duration;
  doc["show"]=record.plan.show; doc["armed"]=record.plan.armed; doc["consumedThrough"]=record.plan.consumedThrough;
  doc["result"]=outcome; doc["active"]=timer.active; doc["testing"]=timer.test; doc["waiting"]=timer.waiting;
  doc["activeShow"]=activeShow;
  doc["remainingMs"]=timer.active && mono<timer.stopAt?timer.stopAt-mono:0;
  doc["testWaitMs"]=timer.waiting && mono<timer.startAt?timer.startAt-mono:0;
  std::string out; serializeJson(doc,out); return out;
}
int command(const std::string& json,std::string& message) {
  DynamicJsonDocument doc(2048);
  if (json.size()>1024 || deserializeJson(doc,json,DeserializationOption::NestingLimit(2)) || !doc.is<JsonObject>()) { message="Invalid request"; return 400; }
  const auto root=doc.as<JsonObjectConst>(); const std::string a=root["action"]|"";
  const auto mono=monotonic(); const auto utc=utcMs(); uint64_t age=0; bool known=false;
  const bool trusted=clockStatus(mono,utc,age,known);
  message="Invalid setting";
  if(a=="syncBrowser"){
    if(!clockEditable()){message="Disarm the schedule and stop playback before changing the clock";return 409;}
    int64_t nextUtc=0;if(!schedule::readBrowserTime(root["utcMs"],nextUtc)){message="Send a valid UTC time in milliseconds (2024–2037)";return 400;}
    static uint64_t browserRequest=0;if(browserRequest&&mono-browserRequest<2000){message="Wait two seconds before syncing again";return 429;}
    timeval value{};value.tv_sec=time_t(nextUtc/1000);value.tv_usec=suseconds_t((nextUtc%1000)*1000);
    if(settimeofday(&value,nullptr)!=0){message="Could not set the controller clock";return 503;}
    const auto receivedAt=monotonic();
    portENTER_CRITICAL(&clockMux);clockSync.mark(schedule::ClockSource::Browser,receivedAt);portEXIT_CRITICAL(&clockMux);
    browserRequest=mono;message="Clock synchronized from browser";return 200;
  }
  if (a=="sync") {
    if(!clockEditable()){message="Disarm the schedule and stop playback before changing the clock";return 409;}
    if(!network::connected()){message="NTP needs a Wi-Fi connection. In hotspot mode, sync with this device instead";return 409;}
    static uint64_t requested=0;
    if (requested && mono-requested<15000) { message="Wait 15 seconds before requesting another clock sync"; return 429; }
    sntp_restart(); requested=mono; return 200;
  }
  if (a=="stop" || a=="disarm") {
    if (!release()) { message="Could not disarm the schedule: storage error"; return 503; }
    return 200;
  }
  if (timer.active || record.plan.armed) { message="Stop the timed show or select Disarm first"; return 409; }
  unsigned show=0,duration=0;
  if (!studio::integer(root["show"],studio::showCount+studio::sequenceCount-1,show) || !studio::integer(root["duration"],57600,duration) || duration<1) return 400;
  if(show<studio::showCount&&duration>3600)return 400;
  if(show>=studio::showCount)duration=studio::sequenceSeconds(studio::library().sequences[show-studio::showCount]);
  if (!showReady(show)) { message="Select a saved chase or show and use Save library first"; return 409; }
  if (a=="start" || a=="test") {
    if (control::engine().blackout) { message="Release blackout before starting a timed show"; return 409; }
    if (a=="test") { activeShow=show; waitOutput(); timer.start(mono,duration,5000,true); outcome="test_wait"; }
    else { if (!launch(show,duration,mono)) return 409; outcome="manual_running"; }
    return 200;
  }
  if (a!="save" && a!="arm") return 400;
  if (lastEdit && mono-lastEdit<10000) { message="Wait 10 seconds before saving or arming again"; return 429; }
  int64_t target=0;
  if (!root["date"].is<const char*>() || !schedule::localToUtc(root["date"].as<std::string>(),target)) {
    message="Enter a valid Amsterdam date (2024–2037); nonexistent or ambiguous DST hours are not allowed"; return 400;
  }
  if (a=="arm" && (!trusted || target*1000<utc+5000 || target<=record.plan.consumedThrough)) {
    message="Arm requires a fresh clock sync and an unused start time at least 5 seconds in the future"; return 409;
  }
  auto next=record; next.plan.target=target; next.plan.show=uint8_t(show); next.plan.duration=duration; next.plan.armed=a=="arm"; next.outcome=a=="arm"?1:0;
  if (!persist(next)) { message="Could not save the schedule"; return 503; }
  lastEdit=mono; outcome=resultName(next.outcome);
  if (next.plan.armed) waitOutput();
  return 200;
}
}
