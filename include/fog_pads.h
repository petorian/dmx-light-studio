#pragma once
#include "studio_model.h"

namespace studio {
constexpr uint32_t effectLeaseMs=1000;
struct EffectPulse {
  int owner=-1;
  uint16_t channel=0;
  uint32_t renewed=0, started=0;
  uint16_t duration=0;

  bool active(uint32_t now) const {
    return channel && uint32_t(now-renewed)<effectLeaseMs &&
      (!duration||uint32_t(now-started)<duration);
  }
};

struct FogPads {
  std::array<EffectPulse,padCount> pulses{};

  void update(uint32_t now) {
    for(auto& pulse:pulses)if(!pulse.active(now))pulse={};
  }
  bool start(unsigned index,unsigned channel,uint16_t duration,int owner,uint32_t now) {
    update(now);
    if(!channel||pulses[index].channel)return false;
    for(const auto& pulse:pulses)if(pulse.channel==channel)return false;
    auto& pulse=pulses[index];
    pulse.owner=owner;
    pulse.channel=uint16_t(channel);
    pulse.renewed=pulse.started=now;
    pulse.duration=duration;
    return true;
  }
  void renew(unsigned index,int owner,uint32_t now) {
    auto& pulse=pulses[index];
    if(pulse.owner==owner&&pulse.active(now))pulse.renewed=now;
  }
  void disconnect(int owner) {
    for(auto& pulse:pulses)if(pulse.owner==owner)pulse={};
  }
  unsigned activeMask(uint32_t now) const {
    unsigned mask=0;
    for(unsigned i=0;i<padCount;++i)if(pulses[i].active(now))mask|=1u<<i;
    return mask;
  }
};
}
