#pragma once
#include "color_scene.h"
#include "live_pads.h"
inline void colorSceneTests(void (*checked)(bool,int)) {
#define C(v) checked((v),__LINE__)
  auto owned=std::make_unique<studio::Library>();auto& lib=*owned;
  for(unsigned i=0;i<2;++i){auto& f=lib.fixtures[i];f.used=true;f.profile=i?2:0;f.address=i?10:1;std::strcpy(f.name,"PAR");}
  auto& p=lib.profiles[0];p.count=9;p.reviewed=true;
  for(unsigned i=0;i<6;++i){p.channels[i].function=fixtures::Function(unsigned(fixtures::Function::Red)+i%3);p.channels[i].group=uint8_t(i/3+1);p.channels[i].fade=true;}
  p.channels[6].function=fixtures::Function::Dimmer;p.channels[7].function=fixtures::Function::Position;p.channels[7].position=true;p.channels[8].function=fixtures::Function::Strobe;
  lib.fixtures[2].used=true;lib.fixtures[2].profile=3;lib.fixtures[2].address=30;std::strcpy(lib.fixtures[2].name,"Head");
  studio::Scene scene;const std::array<uint8_t,4> red{200,0,0,0},white{0,0,0,120};
  C(studio::colorScene(lib,7,red,false,255,scene));C(scene.mask.count()==14);C(scene.values[1]==200&&scene.values[12]==200&&scene.values[30]==200&&scene.values[33]==200);C(!scene.mask[10]&&!scene.mask[11]&&!scene.mask[36]&&!scene.mask[37]&&!scene.mask[38]);
  C(studio::colorScene(lib,7,white,true,100,scene));C(scene.mask.count()==16);C(scene.values[4]==120&&scene.values[12]==0&&scene.values[15]==120);C(scene.values[30]==120&&scene.values[31]==120&&scene.values[32]==120);C(scene.values[10]==100&&scene.values[36]==100);
  C(!studio::colorScene(lib,0,red,false,255,scene));C(!studio::colorScene(lib,8,red,false,255,scene));p.reviewed=false;C(!studio::colorScene(lib,4,red,false,255,scene));p.reviewed=true;
  control::Engine e;e.mode=control::Mode::Manual;e.master=255;e.manual[37]=127;e.manual[38]=80;
  studio::LayerMixer mixer;C(studio::colorScene(lib,7,red,false,255,scene));C(mixer.launchColor(lib,e,scene,red,false,1));C(e.manual[37]==127&&e.manual[38]==80);mixer.update(lib,e,2);C(mixer.active());
  lib.scenes[0].used=true;std::strcpy(lib.scenes[0].name,"Strobe");lib.scenes[0].mask.reset();lib.scenes[0].mask.set(38);lib.scenes[0].values[38]=100;C(mixer.launch(lib,e,false,0,0,false,false,3));
  C(studio::colorScene(lib,1,white,false,255,scene));C(mixer.launchColor(lib,e,scene,white,false,4));C(mixer.findPad(0)>=0&&e.manual[38]==100);C(e.manual[30]==0&&e.manual[12]==0&&e.manual[37]==127);C(mixer.layers[0].rgbw==white);
  const auto instance=mixer.layers[0].instance;C(mixer.stop(lib,e,0,instance,5));C(e.manual[4]==0&&e.manual[38]==100);C(!mixer.launchColor(lib,e,scene,red,true,6));e.mode=control::Mode::ArtNet;C(!mixer.launchColor(lib,e,scene,red,false,7));
  e.mode=control::Mode::Manual;mixer.clear();
  for(unsigned i=0;i<4;++i){auto& s=lib.scenes[i];s.used=true;std::strcpy(s.name,"Cue");s.mask.reset();s.values.fill(0);s.mask.set(10+i);s.values[10+i]=50;C(mixer.launch(lib,e,false,i,int(i),false,false,10+i));}
  C(studio::colorScene(lib,1,red,false,255,scene));C(!mixer.launchColor(lib,e,scene,red,false,20));for(unsigned i=0;i<4;++i)C(mixer.findPad(int(i))>=0);
  mixer.clear();e.mode=control::Mode::Manual;e.manual.fill(0);e.manual[37]=127;
  studio::Movement motion;motion.used=true;motion.fixture=2;motion.count=1;motion.offsets[0]=7;std::strcpy(motion.name,"Wave");
  C(mixer.launchMovement(lib,e,motion,0,2,false,false,100));C(mixer.launchColor(lib,e,scene,red,false,100));
  C(e.mode==control::Mode::Playback&&mixer.findPad(2)>=0);mixer.update(lib,e,1100);const auto position=e.playback[37];
  C(position!=127&&e.playback[1]==200);C(studio::colorScene(lib,3,white,true,100,scene));C(mixer.launchColor(lib,e,scene,white,false,1100));
  C(mixer.findPad(2)>=0&&e.playback[37]==position&&e.playback[10]==100);
  mixer.update(lib,e,2100);C(e.playback[37]!=position&&e.playback[4]==120);
  e.blackoutPolicy=studio::blackoutPolicy(lib);e.setBlackout(true);const auto dark=e.output(2100);C(dark[4]==0&&dark[37]==e.playback[37]);
#undef C
}
