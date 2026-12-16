#pragma once
#include "ux_commands.h"
inline void uxCommandTests(void (*checked)(bool,int)){
#define U(v) checked((v),__LINE__)
  auto owned=std::make_unique<studio::Library>();auto& lib=*owned;unsigned pad=99;
  lib.scenes[0].used=true;lib.pads[0].kind=studio::PadKind::Scene;
  U(studio::captureDestination(lib,1,6,7,true,pad)==studio::CaptureDestination::Stale&&pad==studio::padCount);
  U(studio::captureDestination(lib,0,7,7,true,pad)==studio::CaptureDestination::Occupied&&pad==studio::padCount);
  U(studio::captureDestination(lib,1,7,7,true,pad)==studio::CaptureDestination::Ready&&pad==1);
  for(auto& p:lib.pads)p.kind=studio::PadKind::Scene;
  U(studio::captureDestination(lib,1,7,7,true,pad)==studio::CaptureDestination::NoPad);
  U(studio::captureDestination(lib,1,7,7,false,pad)==studio::CaptureDestination::Ready&&pad==studio::padCount);
  U(!lib.scenes[1].used);
  auto& f=lib.fixtures[0];f.used=true;f.profile=2;f.address=8;control::Engine e;e.mode=control::Mode::Manual;e.manual[9]=81;e.manual[10]=20;e.manual[14]=5;
  U(studio::fixtureDimmers(lib,e,0,255,false));U(e.manual[8]==255&&e.manual[9]==81&&e.manual[10]==20&&e.manual[14]==5);
  U(!studio::fixtureDimmers(lib,e,0,0,true)&&e.manual[8]==255);e.mode=control::Mode::ArtNet;U(!studio::fixtureDimmers(lib,e,0,0,false)&&e.manual[8]==255);
#undef U
}
