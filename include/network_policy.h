#pragma once
#include <cstdint>
namespace netpolicy {
constexpr uint32_t attemptMs=30000;
enum class Mode { Connecting, Client, Hotspot };
enum class Action { None, TryClient, StartHotspot };
struct Policy {
  Mode mode=Mode::Hotspot;uint32_t since=0;bool credentials=false;
  Action begin(bool configured,uint32_t now){credentials=configured;since=now;mode=configured?Mode::Connecting:Mode::Hotspot;return configured?Action::TryClient:Action::StartHotspot;}
  Action tick(bool connected,uint32_t now){
    if(mode==Mode::Hotspot)return Action::None; // Latched: never scan/reconnect until explicitly requested.
    if(connected){mode=Mode::Client;return Action::None;}
    if(mode==Mode::Client){mode=Mode::Connecting;since=now;return Action::TryClient;}
    if(uint32_t(now-since)>=attemptMs){mode=Mode::Hotspot;return Action::StartHotspot;}
    return Action::None;
  }
  Action hotspot(uint32_t now){mode=Mode::Hotspot;since=now;return Action::StartHotspot;}
  Action client(uint32_t now){if(!credentials)return Action::None;mode=Mode::Connecting;since=now;return Action::TryClient;}
  Action toggle(uint32_t now){return mode==Mode::Hotspot?client(now):hotspot(now);}
};
struct Button {
  bool down=false,handled=false;uint32_t since=0;
  bool tick(bool pressed,uint32_t now){if(!pressed){down=handled=false;return false;}if(!down){down=true;since=now;}if(!handled&&uint32_t(now-since)>=3000){handled=true;return true;}return false;}
};
inline const char* name(Mode mode){return mode==Mode::Hotspot?"hotspot":mode==Mode::Client?"client":"connecting";}
inline uint32_t led(Mode mode,uint32_t now,bool artnet=false){
  if(artnet&&now%1000<100)return 0x000c00; // Short traffic flash; the dominant color still identifies the mode.
  return mode==Mode::Hotspot?0x100600:mode==Mode::Client?0x00050c:(now/400)%2?0x00000c:0;
}
}
