#pragma once
#include "scheduler_model.h"
#include "scheduler_json.h"
#include "controller.h"
inline void schedulerTests(void (*checked)(bool,int)) {
#define verify(v) checked((v),__LINE__)
  int64_t epoch=0;
  verify(schedule::localToUtc("2027-01-01T00:00:00",epoch) && epoch==1798758000LL);
  verify(schedule::localToUtc("2024-01-01T00:00:00",epoch) && epoch==1704063600LL);
  verify(!schedule::localToUtc("2026-02-29T00:00:00",epoch));
  verify(schedule::localToUtc("2028-02-29T12:00:00",epoch));
  verify(!schedule::localToUtc("2027-01-01T24:00:00",epoch));
  verify(!schedule::localToUtc("2027-01-01T00:60:00",epoch));
  verify(!schedule::localToUtc("2027-01-01T00:00:60",epoch));
  verify(!schedule::localToUtc("2038-01-01T00:00:00",epoch));
  verify(!schedule::localToUtc("2023-12-31T23:59:59",epoch));
  verify(!schedule::localToUtc("2027-01-01T00:00",epoch));
  verify(!schedule::localToUtc("2027-01-01 00:00:00",epoch));
  verify(!schedule::localToUtc("2027-00-01T00:00:00",epoch));
  verify(!schedule::localToUtc("2027-13-01T00:00:00",epoch));
  verify(!schedule::localToUtc("2027-04-31T00:00:00",epoch));
  for (int year=2024;year<=2037;++year) {
    char text[24]; const auto march=schedule::lastSunday(year,3), october=schedule::lastSunday(year,10);
    verify(march>=25 && march<=31 && october>=25 && october<=31);
    std::snprintf(text,sizeof(text),"%04d-03-%02dT01:59:59",year,march); verify(schedule::localToUtc(text,epoch)); const auto before=epoch;
    std::snprintf(text,sizeof(text),"%04d-03-%02dT02:30:00",year,march); verify(!schedule::localToUtc(text,epoch));
    std::snprintf(text,sizeof(text),"%04d-03-%02dT03:00:00",year,march); verify(schedule::localToUtc(text,epoch) && epoch==before+1);
    std::snprintf(text,sizeof(text),"%04d-10-%02dT02:00:00",year,october); verify(!schedule::localToUtc(text,epoch));
    for (int month=1;month<=12;++month) {
      std::snprintf(text,sizeof(text),"%04d-%02d-15T12:34:56",year,month);
      verify(schedule::localToUtc(text,epoch));
      const auto offset=(month>=4 && month<=10)?7200:3600;
      verify(epoch==schedule::dayNumber(year,month,15)*86400+12*3600+34*60+56-offset);
    }
  }
  schedule::Plan p; p.armed=true; p.target=1798758000; p.duration=60;
  verify(schedule::due(p,p.target*1000-1,true)==schedule::Due::None);
  verify(schedule::due(p,p.target*1000,true)==schedule::Due::Start);
  verify(schedule::due(p,p.target*1000+999,true)==schedule::Due::Start);
  verify(schedule::due(p,p.target*1000+1000,true)==schedule::Due::Missed);
  verify(schedule::due(p,p.target*1000,false)==schedule::Due::Untrusted);
  p.consumedThrough=p.target;
  verify(schedule::due(p,p.target*1000,true)==schedule::Due::None);
  verify(schedule::due(p,(p.target+300)*1000,true)==schedule::Due::None);
  p.consumedThrough=0; p.armed=false;
  verify(schedule::due(p,p.target*1000,true)==schedule::Due::None);
  const auto utc=1798758000000LL;
  verify(!schedule::clockFresh(false,0,0,utc));
  verify(schedule::clockFresh(true,0,0,utc));
  verify(schedule::clockFresh(true,100,100+schedule::clockLifetimeMs-1,utc));
  verify(!schedule::clockFresh(true,100,100+schedule::clockLifetimeMs,utc));
  verify(!schedule::clockFresh(true,100,99,utc));
  verify(!schedule::clockFresh(true,0,0,0));
  verify(schedule::clockFresh(true,0x100000000ULL,0x100000000ULL+50,utc));
  schedule::ClockSync clock;
  verify(!clock.known()&&!clock.fresh(0,utc));clock.mark(schedule::ClockSource::Browser,100);
  verify(clock.known()&&clock.fresh(100,utc)&&clock.age(500)==400);
  verify(!clock.fresh(100+schedule::clockLifetimeMs,utc));verify(!clock.fresh(99,utc));
  verify(std::string(schedule::clockSourceName(clock.source))=="browser");clock.mark(schedule::ClockSource::Ntp,1000);
  verify(clock.fresh(1000,utc)&&clock.age(1000)==0&&std::string(schedule::clockSourceName(clock.source))=="ntp");
  clock={};verify(!clock.known()&&!clock.fresh(0,utc));
  verify(schedule::canSyncClock(false,false,false));verify(!schedule::canSyncClock(true,false,false));verify(!schedule::canSyncClock(false,true,false));verify(!schedule::canSyncClock(false,false,true));
  DynamicJsonDocument request(256);int64_t accepted=42;
  for(const char* body:{"null","\"1798758000000\"","true","1798758000000.5","0","-1","2145913200000"}){verify(!deserializeJson(request,body));verify(!schedule::readBrowserTime(request.as<JsonVariantConst>(),accepted)&&accepted==42);}
  for(const char* body:{"1704063600000","1798758000000","2145913199999"}){verify(!deserializeJson(request,body));verify(schedule::readBrowserTime(request.as<JsonVariantConst>(),accepted));}
  schedule::Timer timer; timer.start(0x100000000ULL,2,5000,true);
  verify(timer.active && timer.waiting && timer.test);
  verify(!timer.ready(0x100000000ULL+4999));
  verify(timer.ready(0x100000000ULL+5000));
  verify(!timer.finished(0x100000000ULL+6999));
  verify(timer.finished(0x100000000ULL+7000));
  verify(!timer.ready(0x100000000ULL+8000));
  timer.stop(); verify(!timer.active && !timer.test);
  control::Engine e; e.setMode(control::Mode::Scheduled,0); e.playback[1]=16;
  verify(e.output(0)[1]==16); e.setBlackout(true); verify(e.output(0)[1]==0);
#undef verify
}
