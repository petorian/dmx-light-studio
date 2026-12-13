#pragma once
#include "live_pads.h"
#include "backup_model.h"
#include <cmath>
#include <chrono>
inline void movementTests(void (*checked)(bool,int)) {
#define M(v) checked((v),__LINE__)
  auto owner=std::make_unique<studio::Library>();auto& lib=*owner;
  DynamicJsonDocument profile(6000);auto o=profile.to<JsonObject>();o["manufacturer"]="Example";o["model"]="Arms";o["mode"]="26CH";o["reviewed"]=true;auto cs=o.createNestedArray("channels");
  for(unsigned i=0;i<26;++i){auto c=cs.createNestedObject();std::string name=i>=3&&i<=8?"Beam "+std::to_string(i-2)+" rotation":i==19?"Laser":"Other";c["name"]=name;c["function"]=i==0?"pan":i==11?"red":i>=3&&i<=8?"generic":"control";c["default"]=0;c["fade"]=i==11;}
  M(fixtures::read(o,lib.profiles[0]));auto& f=lib.fixtures[0];f.used=true;f.profile=3;f.address=8;std::strcpy(f.name,"DK");
  studio::Movement m;std::strcpy(m.name,"Wave");m.used=true;m.count=6;for(unsigned i=0;i<6;++i)m.offsets[i]=uint8_t(i+3);
  M(studio::movementValid(lib,m));M(studio::positionChannels(lib,0).count()==7);
  auto bad=m;bad.offsets[0]=19;M(!studio::movementValid(lib,bad));bad=m;bad.offsets[1]=bad.offsets[0];M(!studio::movementValid(lib,bad));bad=m;bad.count=17;M(!studio::movementValid(lib,bad));bad=m;bad.cycle=499;M(!studio::movementValid(lib,bad));bad=m;bad.fixture=8;M(!studio::movementValid(lib,bad));
  lib.profiles[0].reviewed=false;M(!studio::movementValid(lib,m));lib.profiles[0].reviewed=true;
  M(studio::movementValue(m,0,0)==87);M(studio::movementValue(m,0,200000)==127);M(studio::movementValue(m,0,400000)==87);
  m.low=167;m.high=127;M(studio::movementValid(lib,m));M(studio::movementValue(m,0,0)==167);M(studio::movementValue(m,0,200000)==127);m.low=87;m.high=127;
  for(unsigned phase=0;phase<65536;++phase){const double expected=std::sin(phase*6.283185307179586/65536)*32767;M(std::abs(studio::movementSine(uint16_t(phase))-expected)<4);}
  m.pattern=1;M(studio::movementValue(m,0,71000)==studio::movementValue(m,5,71000));m.pattern=2;M(studio::movementValue(m,0,0)==87&&studio::movementValue(m,1,0)==127);m.pattern=0;
  auto rev=m;rev.reverse=true;M(studio::movementValue(m,1,71000)!=studio::movementValue(rev,1,71000));M(studio::movementValue(m,0,71000)==studio::movementValue(rev,0,71000));
  lib.movements[0]=m;lib.pads[0].kind=studio::PadKind::Movement;lib.pads[0].target=0;M(studio::valid(lib));
  auto& color=lib.scenes[0];color.used=true;std::strcpy(color.name,"Blue");color.mask.reset();color.mask.set(19);color.values[19]=190;lib.pads[1].kind=studio::PadKind::Scene;
  control::Engine e;e.mode=control::Mode::Manual;e.master=255;for(unsigned c=11;c<=16;++c)e.manual[c]=127;
  studio::LayerMixer mixer;M(mixer.launchPad(lib,e,1,false,false,100));M(mixer.launchPad(lib,e,0,false,false,100));M(e.mode==control::Mode::Playback);
  mixer.update(lib,e,600);M(e.playback[19]==190);M(e.playback[11]>=87&&e.playback[11]<=127);M(e.playback[27]==0);const int slot=mixer.findPad(0);const auto instance=mixer.layers[slot].instance;
  M(mixer.pause(true));const auto frozen=e.playback;mixer.update(lib,e,1600);M(e.playback==frozen);M(mixer.pause(false));mixer.update(lib,e,2600);M(e.playback[11]!=frozen[11]);
  e.setBlackout(true);M(e.output(2600)[11]==0);mixer.update(lib,e,3600);e.setBlackout(false);const auto held=e.playback;
  M(!mixer.stop(lib,e,slot,instance+1,3600));M(mixer.stop(lib,e,slot,instance,3600));M(e.mode==control::Mode::Manual&&e.manual[11]==held[11]&&e.manual[19]==190);M(mixer.findPad(1)>=0);
  M(!mixer.launchPad(lib,e,0,false,true,4000));e.mode=control::Mode::ArtNet;M(!mixer.launchPad(lib,e,0,false,false,4000));mixer.update(lib,e,4000);M(!mixer.active());
  e.mode=control::Mode::Manual;M(mixer.launchMovement(lib,e,m,4,-1,true,false,5000,true));mixer.update(lib,e,14000);M(mixer.active());mixer.update(lib,e,15000);M(!mixer.active()&&e.mode==control::Mode::Manual&&e.manual[11]>=87&&e.manual[11]<=127);
  // Readdressing follows the fixture; removing/changing a used movement fixture is rejected.
  auto moved=f;moved.address=40;M(studio::repatch(lib,0,moved));M(studio::movementMask(lib,lib.movements[0])[43]);M(!studio::repatch(lib,0,studio::Fixture{}));M(studio::repatch(lib,0,f));
  DynamicJsonDocument doc(49152);studio::writeLibrary(doc.to<JsonObject>(),lib);M(!doc.overflowed());auto restored=std::make_unique<studio::Library>();M(studio::readLibrary(doc.as<JsonObjectConst>(),*restored,false,true,true,true,true));M(restored->movements[0].count==6&&restored->pads[0].kind==studio::PadKind::Movement);
  doc.remove("movements");M(!studio::readLibrary(doc.as<JsonObjectConst>(),*restored,false,true,true,true,true));doc["pads"][0]["kind"]=0;doc["pads"][0]["target"]=0;M(studio::readLibrary(doc.as<JsonObjectConst>(),*restored,false,true,true,true,false));M(!restored->movements[0].used);
  mixer.clear();e.mode=control::Mode::Manual;M(mixer.launchPad(lib,e,0,false,false,0xfffffff0u));mixer.update(lib,e,0xffffffe0u);M(mixer.layers[mixer.findPad(0)].player.elapsed==0);mixer.update(lib,e,100);M(mixer.layers[mixer.findPad(0)].player.elapsed==11600);
  // Four disjoint movements share the existing playback slots; fifth rejects atomically.
  mixer.clear();e.mode=control::Mode::Manual;
  for(unsigned i=0;i<4;++i){auto one=m;one.count=1;one.offsets[0]=uint8_t(i+3);M(mixer.launchMovement(lib,e,one,i,int(i),false,false,100));}
  M(mixer.active()&&mixer.layers[3].used);auto fifth=m;fifth.count=1;fifth.offsets[0]=7;M(!mixer.launchMovement(lib,e,fifth,0,9,false,false,200));
  M(mixer.layers[0].pad==0&&mixer.layers[3].pad==3);mixer.update(lib,e,1000);M(mixer.layers[3].player.elapsed==90000);
  // Maximum movement definitions round-trip in backups with the full existing scene/chase library.
  auto snap=std::make_unique<backup::Snapshot>();snap->library=lib;for(unsigned i=0;i<4;++i)snap->library.movements[i]=m;
  for(auto& sc:snap->library.scenes){sc=color;}
  for(auto& sh:snap->library.shows){sh.used=true;std::strcpy(sh.name,"Chase");sh.count=16;for(auto& step:sh.steps)step={0,1000,1000};}
  DynamicJsonDocument backupDoc(backup::jsonCapacity);backup::write(backupDoc.to<JsonObject>(),*snap);M(!backupDoc.overflowed()&&measureJson(backupDoc)<=backup::maxBytes);
  auto restoredSnap=std::make_unique<backup::Snapshot>();M(backup::read(backupDoc.as<JsonObjectConst>(),*restoredSnap));M(restoredSnap->library.movements[3].count==6);
  // Eight simulated hours: bounded phase, stable channel ownership, output limits, no wall-clock wait.
  mixer.clear();e.mode=control::Mode::Manual;M(mixer.launchPad(lib,e,0,false,false,0));const auto begin=std::chrono::steady_clock::now();
  for(uint32_t now=33;now<8u*60*60*1000;now+=33){mixer.update(lib,e,now);if(now%3300==0){M(mixer.active());for(unsigned c=43;c<=48;++c)M(e.playback[c]>=87&&e.playback[c]<=127);M(e.playback[27]==0);}}
  const auto ms=std::chrono::duration_cast<std::chrono::milliseconds>(std::chrono::steady_clock::now()-begin).count();std::cout<<"Movement: 8 simulated hours in "<<ms<<" ms (host, not hardware soak)\n";
  M(mixer.stopAll(e,false,28800000));M(!mixer.active()&&e.manual[43]==0);
#undef M
}
