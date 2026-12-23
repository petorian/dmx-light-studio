#include "artnet_protocol.h"
#include "portal_protocol.h"
#include "controller.h"
#include "websocket_protocol.h"
#include "auth_session.h"
#include "admin_password.h"
#include "factory_reset_model.h"
#include "onboarding_policy.h"
#include "studio_tests.h"
#include "scheduler_tests.h"
#include "ayra7_tests.h"
#include "backup_tests.h"
#include "profile_tests.h"
#include "capability_tests.h"
#include "preset_filter_tests.h"
#include "pad_tests.h"
#include "layer_tests.h"
#include "movement_tests.h"
#include "render_tests.h"
#include "blackout_tests.h"
#include "color_scene_tests.h"
#include "ux_command_tests.h"
#include "sequence_tests.h"
#include "network_policy_tests.h"
#include "wifi_scan_model.h"
#include "show_package_tests.h"
#include "catalog_tests.h"
#include <cassert>
#include <iostream>
#include <vector>
#include <random>

namespace {
unsigned checks = 0;
void checked(bool value, int line) { ++checks; if (!value) { std::cerr << "FAIL at line " << line << ", check " << checks << '\n'; std::abort(); } }
#define check(value) checked((value), __LINE__)
std::vector<uint8_t> dmxPacket(uint16_t universe, size_t length=512, uint8_t sequence=1) {
  std::vector<uint8_t> b(18+length,0);
  std::copy_n(artnet::id,8,b.begin()); b[9]=0x50; b[11]=14;
  b[12]=sequence; b[14]=uint8_t(universe); b[15]=uint8_t(universe>>8);
  b[16]=uint8_t(length>>8); b[17]=uint8_t(length);
  for (size_t i=0;i<length;++i) b[18+i]=uint8_t(i);
  return b;
}
void frames() {
  dmx::Frame f{};
  check(!dmx::setChannel(f,0,255)); check(!dmx::setChannel(f,513,255));
  check(dmx::setChannel(f,1,64)); check(dmx::setChannel(f,512,255));
  check(f[0]==0 && f[1]==64 && f[512]==255);
  for (uint8_t step=0;step<5;++step) {
    const auto frame=dmx::testFrame(step,64);
    for (size_t c=0;c<=512;++c) check(frame[c]==(step<4 && c==size_t(step+1)?64:0));
  }
  check(dmx::testStep(1999,2000)==0); check(dmx::testStep(2000,2000)==1);
  check(dmx::testStep(9999,2000)==4); check(dmx::testStep(10000,2000)==0);
}
void packets() {
  auto b=dmxPacket(0);
  for (size_t i=0;i<b.size();++i) check(artnet::parse(b.data(),i,0).kind==artnet::Kind::Invalid);
  auto p=artnet::parse(b.data(),b.size(),0);
  check(p.kind==artnet::Kind::Dmx && p.length==512 && p.data[511]==255);
  check(artnet::parse(b.data(),b.size(),1).kind==artnet::Kind::Ignored);
  for (int i=0;i<8;++i) { b[i]^=1; check(artnet::parse(b.data(),b.size(),0).kind==artnet::Kind::Invalid); b[i]^=1; }
  b[11]=13; check(artnet::parse(b.data(),b.size(),0).kind==artnet::Kind::Invalid); b[11]=14;
  b[15]=128; check(artnet::parse(b.data(),b.size(),0).kind==artnet::Kind::Invalid); b[15]=0;
  for (size_t n: {size_t(0),size_t(1),size_t(3),size_t(511),size_t(513)}) {
    auto invalid=dmxPacket(0,n); check(artnet::parse(invalid.data(),invalid.size(),0).kind==artnet::Kind::Invalid);
  }
  for (uint16_t u: {uint16_t(0),uint16_t(15),uint16_t(16),uint16_t(255),uint16_t(256),uint16_t(32767)}) {
    auto valid=dmxPacket(u,4); check(artnet::parse(valid.data(),valid.size(),u).kind==artnet::Kind::Dmx);
  }
  uint8_t poll[18]{}; std::copy_n(artnet::id,8,poll); poll[9]=0x20; poll[11]=14;
  check(artnet::parse(poll,14,0).kind==artnet::Kind::Poll);
  poll[12]=0x20; poll[15]=20; poll[17]=10;
  check(artnet::parse(poll,14,15).kind==artnet::Kind::Invalid);
  check(artnet::parse(poll,18,15).kind==artnet::Kind::Poll);
  check(artnet::parse(poll,18,9).kind==artnet::Kind::Ignored);
  uint8_t ip[]={192,168,1,4},mac[]={1,2,3,4,5,6};
  const auto reply=artnet::pollReply(ip,mac,0x1234,true,true,settings::Loss::Blackout);
  check(reply.size()==239 && reply[8]==0 && reply[9]==0x21);
  check(!std::memcmp(reply.data()+10,ip,4)); check(!std::memcmp(reply.data()+201,mac,6));
  check(!std::memcmp(reply.data()+207,ip,4));
  check(reply[18]==0x12 && reply[19]==3 && reply[190]==4);
  check(reply[173]==1 && reply[174]==128 && reply[182]==128 && reply[211]==1);
  check(reply[212]==0x0f && reply[217]==0x60 && reply[227]==44);
}
void watchdog() {
  auto b=dmxPacket(0,512,254); auto p=artnet::parse(b.data(),b.size(),0);
  artnet::Receiver r;
  check(r.ingest(p,1,100)); check(r.frame[0]==0 && r.frame[512]==255);
  check(!r.ingest(p,1,200)); check(r.outOfOrder==1 && r.lastMs==100);
  p.sequence=255; check(r.ingest(p,1,200)); p.sequence=1; check(r.ingest(p,1,300));
  p.sequence=255; check(!r.ingest(p,1,400));
  p.sequence=2; check(!r.ingest(p,2,500)); p.physical=1; check(!r.ingest(p,1,500));
  check(!r.expire(2799,2500,settings::Loss::Blackout));
  check(r.expire(2800,2500,settings::Loss::Blackout)); check(!r.active && r.frame==dmx::Frame{});
  check(r.ingest(p,2,3000)); check(r.active && r.source==2);
  check(r.expire(5500,2500,settings::Loss::Hold)); check(!r.active && r.frame[512]==255);
  auto shortData=dmxPacket(0,4,0); p=artnet::parse(shortData.data(),shortData.size(),0);
  check(r.ingest(p,3,6000)); check(r.frame[5]==0 && r.frame[512]==0);
  check(r.ingest(p,3,6001));
  r.lose(settings::Loss::Blackout); check(r.frame==dmx::Frame{});
  check(r.ingest(p,3,0xfffffff0)); check(!r.expire(20,1000,settings::Loss::Blackout));
  check(r.expire(1000,1000,settings::Loss::Blackout));
}
void configuration() {
  char setup[settings::setupSecretLength + 1]{};
  uint8_t random[settings::setupSecretLength]{};
  for (unsigned value=0; value<256; ++value) {
    std::fill_n(random,settings::setupSecretLength,uint8_t(value));
    check(settings::makeSetupSecret(random,sizeof(random),setup,sizeof(setup)));
    check(std::strlen(setup)==10 && settings::validSetupSecret(setup,10));
    check(!std::strpbrk(setup,"IO01"));
  }
  check(!settings::makeSetupSecret(random,sizeof(random),setup,10));
  check(!settings::makeSetupSecret(random,9,setup,sizeof(setup)));
  check(!settings::validSetupSecret("0123456789abcdef0123",20));
  check(!settings::validSetupSecret("AAAAAAAAA0",10));
  check(settings::validSetupSecret("ABCDEFGHJK",10));
  settings::Config c{}; check(settings::valid(c));
  std::strcpy(c.ssid,"test"); check(!settings::valid(c)); std::strcpy(c.password,"password123"); check(settings::valid(c));
  c.universe=32768; check(!settings::valid(c)); c.universe=0;
  c.timeoutMs=999; check(!settings::valid(c)); c.timeoutMs=2500;
  std::strcpy(c.hostname,"-invalid"); check(!settings::valid(c)); std::strcpy(c.hostname,"dmx-123");
  c.staticIp=1;
  check(settings::parseIp("192.168.1.20",c.ip)); check(settings::parseIp("192.168.1.1",c.gateway));
  check(settings::parseIp("255.255.255.0",c.mask)); check(settings::parseIp("192.168.1.1",c.dns));
  check(settings::valid(c)); c.ip[3]=0; check(!settings::valid(c)); c.ip[3]=255; check(!settings::valid(c)); c.ip[3]=20;
  c.mask[2]=253; check(!settings::valid(c)); c.mask[2]=255;
  c.gateway[2]=2; check(!settings::valid(c)); c.gateway[2]=1;
  c.ip[2]=4; c.gateway[2]=4; check(!settings::valid(c));
  uint8_t result[4]{};
  for (const char* bad: {"", "1.2.3", "256.1.1.1", "1.2.3.4x", "1.2.3.-1", " 1.2.3.4", "1.2.3.4.5"}) check(!settings::parseIp(bad,result));
  uint32_t n=0; check(!settings::number("429496729600",32767,n)); check(!settings::number("-1",32767,n));
  check(settings::number("32767",32767,n) && n==32767);
}
void http() {
  portal::Request r{};
  const std::string get="GET / HTTP/1.1\r\nHost: 192.168.4.1\r\nAuthorization: Basic abc\r\n\r\n";
  for (size_t i=0;i<get.size();++i) check(portal::parse(get.data(),i,r)==portal::State::Pending);
  check(portal::parse(get.data(),get.size(),r)==portal::State::Complete && r.authorization=="Basic abc");
  check(!r.acceptsGzip);
  for(const char* encoding:{"gzip","gzip, deflate, br","br, GZip;q=0.5"}) {
    const auto request="GET /studio.js HTTP/1.1\r\nAccept-Encoding: "+std::string(encoding)+"\r\n\r\n";
    check(portal::parse(request.data(),request.size(),r)==portal::State::Complete&&r.acceptsGzip);
  }
  for(const char* encoding:{"","br","gzip;q=0","gzip;q=0.00","xgzip"})check(!portal::acceptsGzip(encoding));
  const std::string browserPost="POST /api/control HTTP/1.1\r\nContent-Type: application/x-www-form-urlencoded;charset=UTF-8\r\nContent-Length: 3\r\n\r\na=b";
  check(portal::parse(browserPost.data(),browserPost.size(),r)==portal::State::Complete);
  const std::string showPost="POST /api/show HTTP/1.1\r\nContent-Type: application/json\r\nContent-Length: 2\r\n\r\n{}";
  check(portal::parse(showPost.data(),showPost.size(),r)==portal::State::Complete);
  for (const auto& raw: {std::string(4097,'x'), std::string("GET / HTTP/1.1\r\nContent-Length: 4\r\n\r\n"),
       std::string("POST /save HTTP/1.1\r\nContent-Length: 999999\r\n\r\n"),
       std::string("POST /save HTTP/1.1\r\nContent-Length: 0\r\nContent-Length: 0\r\n\r\n"),
       std::string("GET / HTTP/1.1\r\nTransfer-Encoding: chunked\r\n\r\n")})
    check(portal::parse(raw.data(),raw.size(),r)==portal::State::Invalid);
  portal::Form f{};
  std::string body="ssid=My+wifi&password=hello%26world&hostname=dmx-controller&universe=0&timeout=2500&loss=0&static=0";
  check(portal::form(body.data(),body.size(),f)); check(std::string(f.get("ssid"))=="My wifi");
  settings::Config previous{},next{}; check(portal::configure(f,previous,next)); check(std::string(next.password)=="hello&world");
  previous=next;
  body="ssid=My+wifi&password=&hostname=dmx-controller&universe=0&timeout=2500&loss=1&static=0";
  check(portal::form(body.data(),body.size(),f) && portal::configure(f,previous,next)); check(next.loss==settings::Loss::Hold);
  body="ssid=Other&password=&hostname=dmx-controller&universe=0&timeout=2500&loss=0&static=0";
  check(portal::form(body.data(),body.size(),f) && !portal::configure(f,previous,next));
  for (const char* bad: {"a=%00", "a=%0A", "a=%", "a=%xx", "a=1&a=2", "bad"}) check(!portal::form(bad,std::strlen(bad),f));
  check(portal::escape("<>&\"'")=="&lt;&gt;&amp;&quot;&#39;");
  check(portal::equal("secret","secret") && !portal::equal("secret","Secret"));
}
void controller() {
  control::Engine e;
  check(e.mode==control::Mode::Manual && e.output(0)==dmx::Frame{});
  auto frame=dmx::Frame{}; frame[1]=100; frame[512]=254;
  e.receive(frame); check(e.output(0)==dmx::Frame{});
  e.setMode(control::Mode::ArtNet,0);
  e.receive(frame); check(e.output(0)==frame);
  check(!e.setChannel(1,255) && !e.rgbw(255,0,0,0));
  e.setBlackout(true); frame[1]=255; e.receive(frame); check(e.output(1)==dmx::Frame{});
  e.setMode(control::Mode::Manual,5); check(e.output(5)==dmx::Frame{});
  e.setBlackout(false); check(e.output(6)==dmx::Frame{});
  check(e.rgbw(255,128,0,0)); check(e.output(7)[1]==64 && e.output(7)[2]==32);
  check(e.setChannel(512,250)); check(e.output(8)[512]==250);
  frame[512]=123; e.receive(frame); check(e.output(8)[512]==250);
  check(!e.setChannel(0,255) && !e.setChannel(513,255) && !e.setChannel(1,256));
  check(!e.setAddress(0) && !e.setAddress(510));
  check(e.setAddress(2)); check(e.manual[1]==0 && e.manual[2]==255 && e.manual[3]==128);
  check(e.setAddress(509)); check(e.manual[509]==255 && e.manual[510]==128 && e.manual[512]==0);
  check(e.setMaster(255)); check(e.output(10)[509]==255);
  e.setMode(control::Mode::ArtNet,11); check(e.output(11)==frame);
  e.setBlackout(true); e.receive(frame); check(e.output(12)==dmx::Frame{});
  e.setMode(control::Mode::Automatic,100); check(e.output(100)==dmx::Frame{});
  e.setBlackout(false); check(e.output(100)[509]==255); check(e.output(2100)[510]==255);
  check(e.output(8100)==dmx::Frame{}); check(e.output(10100)[509]==255);
  check(!e.setSpeed(0) && !e.setSpeed(10001)); check(e.setSpeed(250));
  e.setMode(control::Mode::Manual,10101); check(e.manual==dmx::Frame{});
  e.setMode(control::Mode::Automatic,0xfffffff0); check(e.output(20)[509]==255);
  check(control::validLabel("Achtergrond")); check(control::validLabel("Kleur \xc3\xa9"));
  check(!control::validLabel("bad\nname")); check(!control::validLabel("\xff"));
  check(!control::validLabel("\xed\xa0\x80")); check(!control::validLabel("1234567890123456789012345"));
  control::Layout layout{}; check(control::validLayout(layout)); layout.groups[0].last=513; check(!control::validLayout(layout));
}
void websockets() {
  uint8_t bytes[]={0x89,0x83,1,2,3,4,uint8_t('d'^1),uint8_t('m'^2),uint8_t('x'^3)};
  websocket::Frame frame;
  for (size_t n=0;n<sizeof(bytes);++n) check(websocket::parse(bytes,n,frame)==websocket::State::Pending);
  check(websocket::parse(bytes,sizeof(bytes),frame)==websocket::State::Complete);
  check(websocket::payload(bytes,frame)=="dmx" && frame.opcode==9 && frame.consumed==sizeof(bytes));
  bytes[1]=3; check(websocket::parse(bytes,sizeof(bytes),frame)==websocket::State::Invalid); bytes[1]=0x83;
  bytes[0]=0x09; check(websocket::parse(bytes,sizeof(bytes),frame)==websocket::State::Invalid); bytes[0]=0xc9;
  check(websocket::parse(bytes,sizeof(bytes),frame)==websocket::State::Invalid);
  bytes[0]=0x88; bytes[1]=0x81; check(websocket::parse(bytes,sizeof(bytes),frame)==websocket::State::Invalid);
  const auto encoded=websocket::encode(1,"hello"); check(encoded.size()==7 && uint8_t(encoded[0])==0x81 && encoded.substr(2)=="hello");
  check(websocket::encode(1,std::string(8193,'x')).empty());
  check(websocket::sameOrigin("dmx-controller.local","http://dmx-controller.local"));
  check(websocket::sameOrigin("192.168.1.1:80","http://192.168.1.1"));
  check(!websocket::sameOrigin("dmx-controller.local","http://attacker.local"));
  check(!websocket::sameOrigin("dmx-controller.local","http://dmx-controller.local.attacker"));
}
void sessions() {
  authentication::Sessions store;
  const std::string a(32,'a'),b(32,'b');
  check(!store.accepts(a,0)); check(!store.issue("short",0));
  check(store.issue(a,100)); check(store.accepts(a,101)); check(!store.accepts(b,101));
  check(store.issue(b,200)); check(store.accepts(a,201) && store.accepts(b,201));
  store.expire(199); check(store.accepts(b,199)); // Another client's older loop snapshot must not kill a fresh cookie.
  check(store.accepts(a,100+authentication::lifetimeMs-1));
  check(!store.accepts(a,100+authentication::lifetimeMs));
  check(store.accepts(b,100+authentication::lifetimeMs));
  store=authentication::Sessions{};
  check(store.issue(a,0xfffffff0)); check(store.accepts(a,20));
  store.expire(authentication::lifetimeMs); check(!store.accepts(a,authentication::lifetimeMs));
  for (int i=0;i<8;++i) check(store.issue(std::string(32,char('0'+i)),uint32_t(i)));
  check(store.issue(b,20)); check(!store.accepts(std::string(32,'0'),20)); check(store.accepts(b,20));
  const std::string cookie="other=value; dmx_session="+a+"; ignored=1";
  check(authentication::cookieToken(cookie)==a);
  check(authentication::cookieToken("dmx_session="+a+"; dmx_session="+b).empty());
  check(authentication::cookieToken("not_dmx_session="+a).empty());
  check(authentication::cookieToken("dmx_session=short").empty());
  check(authentication::cookieHeader(a).find("Path=/; HttpOnly; SameSite=Strict; Max-Age=86400")!=std::string::npos);
  check(authentication::cookieHeader("injected\r\nheader").empty());
  portal::Request r;
  const std::string raw="GET /settings HTTP/1.1\r\nHost: dmx-controller.local\r\nCookie: dmx_session="+a+"\r\n\r\n";
  check(portal::parse(raw.data(),raw.size(),r)==portal::State::Complete && authentication::cookieToken(r.cookies)==a);
}
void fuzz() {
  std::mt19937 rng(42);
  uint8_t bytes[600]{};
  for (int i=0;i<25000;++i) {
    size_t n=rng()%601;
    for (size_t j=0;j<n;++j) bytes[j]=uint8_t(rng());
    const auto p=artnet::parse(bytes,n,0);
    check(p.kind!=artnet::Kind::Dmx);
    portal::Request r{}; portal::parse(reinterpret_cast<char*>(bytes),n,r);
    portal::Form f{}; portal::form(reinterpret_cast<char*>(bytes),n,f);
    websocket::Frame frame; websocket::parse(bytes,n,frame);
  }
}
void adminPasswords() {
  check(!adminauth::validPassword("short"));
  check(adminauth::validPassword("eight123"));
  check(adminauth::validPassword("a long passphrase with spaces"));
  check(!adminauth::validPassword(std::string(8,' ')));
  check(adminauth::validPassword(std::string(64,'x')));
  check(!adminauth::validPassword(std::string(65,'x')));
  check(!adminauth::validPassword("eight12\n"));
  check(!adminauth::validPassword(std::string("eight12\0x",9)));
  check(adminauth::validPassword(u8"achtéééé"));
  check(!adminauth::validPassword(u8"éééé"));
  check(!adminauth::validPassword(std::string("eight123\xc0\x80",10)));
  check(!adminauth::validPassword(std::string("eight123\xed\xa0\x80",11)));
  check(!adminauth::validPassword(std::string("eight123\xf4\x90\x80\x80",12)));
  check(!adminauth::validPassword(std::string("eight123\xe2",9)));
  authentication::Sessions sessions;
  const std::string token(32,'a'); check(sessions.issue(token,100));
  sessions=authentication::Sessions{}; check(!sessions.accepts(token,101));
}
void factoryResetTests() {
  using factoryreset::Stage;
  factoryreset::Gesture g;
  g.begin(false,0); check(!g.tick(true,50000) && !g.active()); // normal setup button cannot erase
  g.begin(true,100); check(!g.tick(true,10099) && g.stage==Stage::HoldingBoot);
  check(!g.tick(false,10100) && !g.active()); // release before seeing the ready stage cancels
  g.begin(true,0); check(!g.tick(true,10000) && g.stage==Stage::Release);
  check(!g.tick(true,30000) && g.stage==Stage::Release); // continuing to hold is not confirmation
  check(!g.tick(false,30001) && g.stage==Stage::Confirm);
  check(!g.tick(false,40001) && !g.active()); // confirmation deadline
  g.begin(true,0); g.tick(true,10000); g.tick(false,10001); g.tick(true,10050);
  check(!g.tick(true,12049)); check(g.tick(true,12050) && g.stage==Stage::Erasing);
  check(!g.tick(true,20000)); // only one erase event
  g.begin(true,0); g.tick(true,10000); g.tick(false,10001); g.tick(true,10050);
  check(!g.tick(false,11000) && g.stage==Stage::Confirm); // short second press cancels confirmation
  check(!g.tick(false,20001) && !g.active());
  g.begin(true,0xfffffff0u); check(!g.tick(true,uint32_t(0xfffffff0u+10000u)) && g.stage==Stage::Release);
  struct Store {
    bool pending=false, files=true, network=true, admin=true, writable=true, canFinish=true;
    std::string calls;
    bool markPending() { calls+='I'; if (!writable) return false; pending=true; return true; }
    bool clearFiles() { calls+='F'; return files; }
    bool clearNetwork() { calls+='N'; return network; }
    bool clearAdmin() { calls+='A'; return admin; }
    bool finish() { calls+='P'; if (!canFinish) return false; pending=false; return true; }
  };
  Store s; check(factoryreset::erase(s,false)); check(s.calls=="IFNAP" && !s.pending);
  s=Store{}; s.writable=false; check(!factoryreset::erase(s,false) && s.calls=="I" && !s.pending);
  s=Store{}; s.files=false; check(!factoryreset::erase(s,false) && s.pending && s.calls=="IFNA");
  s.files=true; s.calls.clear(); check(factoryreset::erase(s,true) && s.calls=="FNAP" && !s.pending);
  s=Store{}; s.network=false; check(!factoryreset::erase(s,false) && s.pending);
  s=Store{}; s.admin=false; check(!factoryreset::erase(s,false) && s.pending);
  s=Store{}; s.canFinish=false; check(!factoryreset::erase(s,false) && s.pending);
}
void onboardingTests() {
  using onboarding::Access; using onboarding::Result;
  check(onboarding::access(true,false,"GET","/")==Access::Form);
  check(onboarding::access(true,false,"GET","/settings")==Access::Form);
  check(onboarding::access(true,false,"GET","/onboarding")==Access::Form);
  check(onboarding::access(true,false,"POST","/onboarding")==Access::Enroll);
  check(onboarding::access(true,true,"POST","/onboarding")==Access::Locked);
  check(onboarding::access(true,true,"GET","/")==Access::Complete);
  check(onboarding::access(false,true,"GET","/")==Access::Normal);
  check(onboarding::access(true,false,"GET","/recovery")==Access::Recovery);
  check(onboarding::access(false,true,"GET","/recovery")==Access::Recovery);
  for (const auto* path:{"/api/state","/api/control","/api/studio","/api/schedule","/save","/help","/ws?csrf=test"}) {
    check(onboarding::access(true,false,"GET",path)==Access::Locked);
    check(onboarding::access(true,false,"POST",path)==Access::Locked);
    check(onboarding::access(true,true,"GET",path)==Access::Locked); // stays locked until secured reboot
  }
  struct Store {
    bool ready=false, failAP=false, failAdmin=false;
    std::string calls, apPassword, adminPassword;
    bool enrolled() const { return ready; }
    bool saveAP(const std::string& p) { calls+='A'; if (failAP) return false; apPassword=p; return true; }
    bool saveAdmin(const std::string& p) { calls+='C'; if (failAdmin) return false; adminPassword=p; ready=true; return true; }
  };
  Store s;
  check(onboarding::enroll(s,"short","short")==Result::Invalid && s.calls.empty());
  check(onboarding::enroll(s,"        ","        ")==Result::Invalid && s.calls.empty());
  check(onboarding::enroll(s,u8"achtéééé",u8"achtéééé")==Result::Invalid && s.calls.empty());
  check(onboarding::enroll(s,"chosen password","different password")==Result::Mismatch && s.calls.empty());
  check(onboarding::enroll(s,"chosen password","chosen password")==Result::Created);
  check(s.ready && s.calls=="AC" && s.apPassword==s.adminPassword);
  check(onboarding::enroll(s,"replacement password","replacement password")==Result::AlreadyEnrolled && s.calls=="AC");
  s=Store{}; s.failAP=true;
  check(onboarding::enroll(s,"chosen password","chosen password")==Result::StorageError && !s.ready && s.calls=="A");
  s=Store{}; s.failAdmin=true;
  check(onboarding::enroll(s,"chosen password","chosen password")==Result::StorageError && !s.ready && s.calls=="AC");
  s.failAdmin=false; s.calls.clear();
  check(onboarding::enroll(s,"retry password","retry password")==Result::Created && s.apPassword=="retry password" && s.adminPassword==s.apPassword);
  check(settings::validSetupPassword("eight123",8));
  check(settings::validSetupPassword(std::string(63,'x').c_str(),63));
  check(!settings::validSetupPassword(std::string(64,'x').c_str(),64));
  check(!settings::validSetupPassword(nullptr,8));
  for (unsigned c=0;c<256;++c) if (c<32 || c>126) {
    std::string p="eight123"; p+=char(c);
    check(!settings::validSetupPassword(p.data(),p.size()));
  }
}
}
int main() {
  fogPadTests(checked);
  confettiPadTests(checked);
  uxCommandTests(checked);
  colorSceneTests(checked);
  blackoutTests(checked);
  catalogTests(checked);
  wifiscan::Results networks;
  networks.add("",-10,0,true);networks.add("bad\nlabel",-10,0,true);check(networks.count==0);
  networks.add("Router",-80,1,false);networks.add("Router",-90,3,true);check(networks.count==1&&networks.items[0].supported);
  networks.add("Router",-30,3,true);check(networks.items[0].rssi==-30);
  for(unsigned i=0;i<60;++i){const auto name="Network "+std::to_string(i);networks.add(name.c_str(),-int(i),3,true);}
  check(networks.count==24);for(unsigned i=1;i<networks.count;++i)check(networks.items[i-1].rssi>=networks.items[i].rssi);
  networks.clear();check(networks.count==0);
  frames(); packets(); watchdog(); configuration(); http(); controller(); websockets(); sessions(); adminPasswords(); factoryResetTests(); onboardingTests(); backupTests(checked); profileTests(checked);capabilityTests(checked); presetFilterTests(checked); padTests(checked); layerTests(checked); showPackageTests(checked); studioTests(checked); movementTests(checked);renderTests(checked);sequenceTests(checked); networkPolicyTests(checked); schedulerTests(checked); ayra7Tests(checked); fuzz();
  std::cout << "PASS: " << checks << " checks (DMX, Art-Net, source modes, blackout, HTTP, WebSocket, sessions, fuzz)\n";
}
