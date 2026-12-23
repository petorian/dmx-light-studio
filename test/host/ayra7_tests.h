#pragma once
#include "studio_model.h"
inline void ayra7Tests(void (*checked)(bool,int)) {
#define verify(v) checked((v),__LINE__)
  studio::Library lib{}; auto& f=lib.fixtures[0]; f.used=true; std::strcpy(f.name,"Ayra"); f.profile=2;
  verify(studio::width(2)==7 && studio::rgbOffset(2)==2 && studio::patchValid(lib));
  f.address=506; verify(studio::patchValid(lib)); f.address=507; verify(!studio::patchValid(lib)); f.address=1;
  auto& s=lib.scenes[0]; s.used=true; std::strcpy(s.name,"Licht");
  s.values[1]=128; s.values[2]=17; s.values[3]=64; s.values[7]=221;
  verify(studio::sceneValid(lib,s)); verify(!studio::convertMode(lib,0,0)); verify(f.profile==2 && s.values[2]==17);
  s.values[2]=0; verify(!studio::convertMode(lib,0,0)); s.values[7]=0;
  verify(studio::convertMode(lib,0,0)); verify(f.profile==0 && s.values[1]==32 && s.values[3]==0 && s.values[7]==0);
  const auto original=s.values;
  verify(studio::convertMode(lib,0,2)); verify(s.values[1]==255 && s.values[3]==32 && s.values[2]==0 && s.values[7]==0);
  verify(studio::convertMode(lib,0,0)); verify(s.values==original);
  lib.fixtures[1]=f; lib.fixtures[1].address=5;
  verify(!studio::convertMode(lib,0,2)); verify(f.profile==0 && s.values==original);
  control::Engine e; e.address=506; e.rgbOffset=2; e.fixtureWidth=7; e.sevenAddresses[0]=506;
  e.masterChannels.fill(false); e.masterChannels[506]=true; e.setMode(control::Mode::ArtNet,0); e.setMode(control::Mode::Manual,0);
  verify(e.manual[506]==255 && e.manual[507]==0 && e.manual[512]==0);
  verify(e.rgbw(255,32,16,8)); verify(e.manual[508]==255 && e.manual[511]==8);
  auto frame=e.output(0); verify(frame[506]==64 && frame[508]==255 && frame[509]==32);
  verify(e.setChannel(507,200) && e.setChannel(512,151)); frame=e.output(0);
  verify(frame[507]==200 && frame[512]==151); // Never dim discrete effects with the global master.
  e.setBlackout(true); verify(e.output(0)==dmx::Frame{}); e.setBlackout(false);
  verify(!e.setAddress(507));
  e.setMode(control::Mode::Automatic,0); frame=e.output(0);
  verify(frame[506]==64 && frame[507]==0 && frame[508]==255 && frame[512]==0);
#undef verify
}
