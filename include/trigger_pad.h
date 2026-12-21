#pragma once
#include "fog_pads.h"

namespace studio {
constexpr uint32_t triggerArmMs=5000;
constexpr uint16_t triggerPulseMs=250;
constexpr uint32_t selectorTailMs=50;

struct TriggerPulse {
  int owner=-1;
  uint16_t channel=0, selector=0, delayMs=0;
  uint8_t value=0;
  uint32_t id=0, started=0, renewed=0;

  bool active(uint32_t now) const {
    const unsigned limit=triggerPulseMs+delayMs+(selector?250:0);
    return id&&uint32_t(now-started)<limit&&uint32_t(now-renewed)<effectLeaseMs;
  }
};

class TriggerOutput {
  uint32_t id=0, firstFrame=0, selectedAt=0;
  bool selectionSent=false;

 public:
  void apply(const TriggerPulse& pulse,dmx::Frame& frame,uint32_t now,uint32_t frames) {
    if(!pulse.active(now)||!pulse.selector)return;
    if(id!=pulse.id){
      id=pulse.id;
      firstFrame=frames;
      selectionSent=false;
    }
    // At most one completed frame sampled the output before we set the selector.
    if(!selectionSent&&uint32_t(frames-firstFrame)>=2){
      selectedAt=now;
      selectionSent=true;
    }
    const uint32_t elapsed=now-selectedAt;
    if(selectionSent&&elapsed>=pulse.delayMs+triggerPulseMs+selectorTailMs)return;
    frame[pulse.selector]=pulse.value;
    if(selectionSent&&elapsed>=pulse.delayMs&&elapsed<pulse.delayMs+triggerPulseMs)frame[pulse.channel]=255;
  }
};

class TriggerPad {
  int owner=-1;
  unsigned pad=0;
  uint16_t channel=0;
  uint32_t token=0, armedAt=0, renewed=0, serial=0;

  bool armed(uint32_t now) const {
    return token&&uint32_t(now-armedAt)<triggerArmMs&&uint32_t(now-renewed)<effectLeaseMs;
  }
  bool matches(int client,unsigned index,uint32_t key,uint32_t now) const {
    return client==owner&&index==pad&&key==token&&armed(now);
  }

 public:
  TriggerPulse pulse{};

  uint32_t arm(int client,unsigned index,uint16_t address,uint32_t now) {
    if(!address||armed(now)||pulse.active(now))return 0;
    owner=client;pad=index;channel=address;
    armedAt=renewed=now;
    if(!++serial)++serial;
    token=serial;
    return token;
  }
  void keep(int client,unsigned index,uint32_t key,uint32_t now) {
    if(matches(client,index,key,now))renewed=now;
    if(client==pulse.owner&&index==pad&&key==pulse.id&&pulse.active(now))pulse.renewed=now;
  }
  bool fire(int client,unsigned index,uint32_t key,uint16_t address,uint32_t now,
            uint16_t selector=0,uint8_t value=0,uint16_t delayMs=0) {
    if(!matches(client,index,key,now)||address!=channel)return false;
    token=0;
    pulse.owner=client;pulse.channel=channel;pulse.started=pulse.renewed=now;
    pulse.id=key;pulse.selector=selector;pulse.value=value;pulse.delayMs=delayMs;
    return true;
  }
  void disconnect(int client) {
    if(client==owner)token=0;
    if(client==pulse.owner)pulse={};
  }
  void cancel() {token=0;pulse={};}
  void update(uint32_t now) {
    if(!armed(now))token=0;
    if(!pulse.active(now))pulse={};
  }
  int armedPad(uint32_t now) const {return armed(now)?int(pad):-1;}
};
}
