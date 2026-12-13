#pragma once
#include "network_policy.h"
#include "live_pads.h"
inline void networkPolicyTests(void (*checked)(bool,int)){
#define N(v) checked((v),__LINE__)
  using namespace netpolicy;Policy p;
  N(p.begin(true,0)==Action::TryClient);N(p.mode==Mode::Connecting);N(p.tick(false,29999)==Action::None);N(p.tick(false,30000)==Action::StartHotspot);N(p.mode==Mode::Hotspot);
  for(uint32_t now=31000;now<8u*60*60*1000;now+=1000)N(p.tick(now%2==0,now)==Action::None&&p.mode==Mode::Hotspot);
  N(p.toggle(50000)==Action::TryClient);N(p.tick(true,50010)==Action::None&&p.mode==Mode::Client);N(p.tick(false,50100)==Action::TryClient);N(p.tick(false,80099)==Action::None);N(p.tick(false,80100)==Action::StartHotspot);
  N(p.begin(false,100)==Action::StartHotspot);N(p.toggle(5000)==Action::None&&p.mode==Mode::Hotspot);
  N(p.begin(true,0xfffffff0u)==Action::TryClient);N(p.tick(false,29983)==Action::None);N(p.tick(false,29984)==Action::StartHotspot);
  N(p.begin(true,0)==Action::TryClient);N(p.hotspot(1)==Action::StartHotspot);N(p.client(2)==Action::TryClient);N(p.tick(true,3)==Action::None&&p.mode==Mode::Client);N(p.toggle(4)==Action::StartHotspot);
  Button b;N(!b.tick(true,0));N(!b.tick(true,2999));N(b.tick(true,3000));N(!b.tick(true,9000));N(!b.tick(false,9001));N(!b.tick(true,9002));N(b.tick(true,12002));
  b=Button{};N(!b.tick(true,0xfffffff0u));N(b.tick(true,2984));N(!b.tick(false,2985));N(!b.tick(true,3000));N(!b.tick(false,4000));N(!b.tick(true,5000));N(!b.tick(true,7999));N(b.tick(true,8000));
  N(led(Mode::Hotspot,500)==0x100600);N(led(Mode::Client,500)==0x00050c);N(led(Mode::Connecting,0)==0);N(led(Mode::Connecting,400)==0x00000c);N(led(Mode::Hotspot,50,true)==0x000c00);N(led(Mode::Hotspot,500,true)==0x100600);
  auto owner=std::make_unique<studio::Library>();auto& lib=*owner;std::strcpy(lib.scenes[0].name,"Keep scene");lib.scenes[0].used=true;std::strcpy(lib.shows[0].name,"Keep chase");lib.shows[0].used=true;std::strcpy(lib.movements[0].name,"Keep movement");lib.movements[0].used=true;
  lib.pads[0].kind=studio::PadKind::Scene;lib.pads[1].kind=studio::PadKind::Movement;studio::LayerMixer mixer;
  N(!mixer.clearAssignments(lib,true)&&lib.pads[0].kind==studio::PadKind::Scene);mixer.layers[0].used=true;N(!mixer.clearAssignments(lib,false));mixer.layers[0].used=false;
  N(mixer.clearAssignments(lib,false));for(const auto& pad:lib.pads)N(pad.kind==studio::PadKind::Empty);N(lib.scenes[0].used&&lib.shows[0].used&&lib.movements[0].used);N(std::strcmp(lib.scenes[0].name,"Keep scene")==0&&std::strcmp(lib.movements[0].name,"Keep movement")==0);
#undef N
}
