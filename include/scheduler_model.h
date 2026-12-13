#pragma once
#include <cstdint>
#include <cstdio>
#include <string>

namespace schedule {
constexpr int64_t earliest=1704063600LL, latest=2145913200LL;
constexpr uint64_t clockLifetimeMs=6ULL*60*60*1000;
struct Plan { int64_t target=0, consumedThrough=0; uint32_t duration=60; uint8_t show=0; bool armed=false; };
enum class Due { None, Start, Missed, Untrusted };
inline Due due(const Plan& p,int64_t utcMs,bool trusted) {
  if (!p.armed || p.target<=p.consumedThrough || utcMs<p.target*1000) return Due::None;
  if (!trusted) return Due::Untrusted;
  return utcMs-p.target*1000<1000?Due::Start:Due::Missed;
}
inline bool clockFresh(bool received,uint64_t last,uint64_t now,int64_t utcMs) {
  return received && now>=last && now-last<clockLifetimeMs && utcMs>=earliest*1000 && utcMs<latest*1000;
}
enum class ClockSource : uint8_t { None, Ntp, Browser };
inline const char* clockSourceName(ClockSource source){return source==ClockSource::Ntp?"ntp":source==ClockSource::Browser?"browser":"none";}
inline bool validBrowserTime(int64_t utc){return utc>=earliest*1000 && utc<latest*1000;}
inline bool canSyncClock(bool armed,bool timed,bool playback){return !armed&&!timed&&!playback;}
struct ClockSync {
  ClockSource source=ClockSource::None;uint64_t stamp=0;
  bool known()const{return source!=ClockSource::None;}
  void mark(ClockSource next,uint64_t now){source=next;stamp=now;}
  uint64_t age(uint64_t now)const{return known()&&now>=stamp?now-stamp:0;}
  bool fresh(uint64_t now,int64_t utc)const{return clockFresh(known(),stamp,now,utc);}
};
inline bool leap(int y) { return y%4==0 && (y%100!=0 || y%400==0); }
inline int daysIn(int y,int m) { const int days[]={31,28,31,30,31,30,31,31,30,31,30,31}; return days[m-1]+(m==2 && leap(y)); }
inline int64_t dayNumber(int y,int m,int d) {
  int64_t days=0; for (int year=1970;year<y;++year) days+=leap(year)?366:365;
  for (int month=1;month<m;++month) days+=daysIn(y,month);
  return days+d-1;
}
inline int lastSunday(int y,int m) { const int day=daysIn(y,m); return day-int((dayNumber(y,m,day)+4)%7); }
// EU local-time rules, matching CET-1CEST,M3.5.0,M10.5.0/3.
// Reject the nonexistent spring hour and ambiguous autumn hour explicitly.
inline bool localToUtc(const std::string& text,int64_t& utc) {
  if (text.size()!=19 || text[4]!='-' || text[7]!='-' || text[10]!='T' || text[13]!=':' || text[16]!=':') return false;
  for (size_t i=0;i<text.size();++i) if (i!=4 && i!=7 && i!=10 && i!=13 && i!=16 && (text[i]<'0'||text[i]>'9')) return false;
  const int y=std::stoi(text.substr(0,4)),m=std::stoi(text.substr(5,2)),d=std::stoi(text.substr(8,2));
  const int h=std::stoi(text.substr(11,2)),minute=std::stoi(text.substr(14,2)),s=std::stoi(text.substr(17,2));
  if (y<2024 || y>2037 || m<1 || m>12 || d<1 || d>daysIn(y,m) || h>23 || minute>59 || s>59) return false;
  if ((m==3 || m==10) && d==lastSunday(y,m) && h==2) return false;
  const bool dst=(m>3 && m<10) || (m==3 && (d>lastSunday(y,3) || (d==lastSunday(y,3) && h>=3))) ||
    (m==10 && (d<lastSunday(y,10) || (d==lastSunday(y,10) && h<2)));
  utc=dayNumber(y,m,d)*86400+h*3600+minute*60+s-(dst?7200:3600);
  return utc>=earliest && utc<latest;
}
class Timer {
 public:
  bool active=false, waiting=false, test=false;
  uint64_t startAt=0, stopAt=0;
  void start(uint64_t now,uint32_t duration,uint32_t delay=0,bool testing=false) {
    active=true; waiting=delay!=0; test=testing; startAt=now+delay; stopAt=startAt+uint64_t(duration)*1000;
  }
  bool ready(uint64_t now) const { return active && waiting && now>=startAt && now<stopAt; }
  bool finished(uint64_t now) const { return active && now>=stopAt; }
  void stop() { active=waiting=test=false; }
};
}
