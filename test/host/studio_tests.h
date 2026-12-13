#pragma once
#include "studio_model.h"
#include "studio_json.h"
#include <iostream>
#include <random>
inline void studioTests(void (*checked)(bool,int)) {
#define verify(v) checked((v),__LINE__)
  studio::Library lib{};
  auto& f=lib.fixtures[0]; f.used=true; std::strcpy(f.name,"Ayra");
  verify(studio::valid(lib)); f.address=509; verify(studio::valid(lib)); f.address=510; verify(!studio::valid(lib)); f.address=0; verify(!studio::valid(lib)); f.address=1;
  lib.fixtures[1]=f; verify(!studio::valid(lib)); lib.fixtures[1].address=5; verify(studio::valid(lib)); lib.fixtures[1].profile=1; verify(studio::valid(lib));
  lib.fixtures[1].address=490; verify(studio::valid(lib)); lib.fixtures[1].address=491; verify(!studio::valid(lib)); lib.fixtures[1].address=5;
  auto& red=lib.scenes[0]; red.used=true; std::strcpy(red.name,"Rood"); red.values[1]=64; verify(studio::sceneValid(lib,red));
  red.values[5]=1; verify(!studio::sceneValid(lib,red)); red.values[5]=0; red.values[512]=1; verify(!studio::sceneValid(lib,red)); red.values[512]=0;
  auto& blue=lib.scenes[1]; blue.used=true; std::strcpy(blue.name,"Blauw"); blue.values[3]=64;
  auto& show=lib.shows[0]; show.used=true; std::strcpy(show.name,"Avond"); show.count=2; show.loops=2;
  show.steps[0]={0,1000,1000}; show.steps[1]={1,1000,1000}; verify(studio::valid(lib)); verify(studio::referenced(lib,0)); verify(!studio::referenced(lib,2));
  show.steps[0].scene=12; verify(!studio::showValid(lib,show)); show.steps[0].scene=0;
  show.steps[0].hold=0; verify(!studio::showValid(lib,show)); show.steps[0].hold=1000;
  studio::Player player; dmx::Frame black{};
  verify(!player.start(lib,4,black,0)); verify(player.start(lib,0,black,0));
  verify(player.start(lib,0,black,10)); player.update(lib,9); verify(player.elapsed==0 && player.loop==0); verify(player.start(lib,0,black,0));
  player.update(lib,500); verify(player.frame[1]==32); player.update(lib,1000); verify(player.frame[1]==64); player.update(lib,2500); verify(player.frame[1]==32 && player.frame[3]==32 && player.step==1);
  player.paused=true; player.update(lib,6500); verify(player.frame[1]==32 && player.elapsed==250000);
  player.paused=false; player.speed=200; player.update(lib,6750); verify(player.frame[1]==0 && player.frame[3]==64);
  player.speed=100; player.update(lib,7750); verify(player.step==0 && player.loop==1 && player.frame[3]==64);
  player.update(lib,11750); verify(player.finished && !player.running && player.frame[3]==64);
  player.stop(); verify(!player.finished && player.frame==black);
  show.loops=0; verify(player.start(lib,0,black,0xffffff00u)); player.update(lib,244); verify(player.frame[1]==32);
  player.update(lib,400000244u); verify(player.running && player.step<2 && player.loop>1000); // large gaps without per-loop work
  show.steps[0].fade=0; verify(player.start(lib,0,black,0)); verify(player.frame[1]==64);
  control::Engine e; e.setMode(control::Mode::Manual,0); e.masterChannels[5]=true; e.manual[1]=255; e.manual[5]=255; e.manual[6]=255;
  auto out=e.output(0); verify(out[1]==64 && out[5]==64 && out[6]==255);
  e.setMode(control::Mode::Playback,0); e.playback[1]=37; verify(e.output(0)[1]==37); e.setBlackout(true); verify(e.output(0)==black);
  DynamicJsonDocument doc(48000); studio::writeScene(doc.to<JsonObject>(),red); studio::Scene decoded;
  verify(studio::readScene(doc.as<JsonVariantConst>(),lib,decoded)); verify(decoded.values==red.values);
  doc["values"][0]=-1; verify(!studio::readScene(doc.as<JsonVariantConst>(),lib,decoded)); doc["values"][0]=256; verify(!studio::readScene(doc.as<JsonVariantConst>(),lib,decoded));
  doc["values"][0]=1.5; verify(!studio::readScene(doc.as<JsonVariantConst>(),lib,decoded)); doc["values"][0]="64"; verify(!studio::readScene(doc.as<JsonVariantConst>(),lib,decoded));
  studio::writeShow(doc.to<JsonObject>(),show); studio::Show parsed; verify(studio::readShow(doc.as<JsonVariantConst>(),lib,parsed)); doc["loops"]=-1; verify(!studio::readShow(doc.as<JsonVariantConst>(),lib,parsed));
  doc["loops"]=1; doc["steps"][0]["scene"]=11; verify(!studio::readShow(doc.as<JsonVariantConst>(),lib,parsed));
  verify(deserializeJson(doc,"{\"a\":[[[[[[[[0]]]]]]]]}",DeserializationOption::NestingLimit(6))!=DeserializationError::Ok);
  std::mt19937 rng(123);
  for (size_t i=0;i<1000;++i) {
    lib.fixtures[1].address=uint16_t(rng()%550); lib.fixtures[1].profile=uint8_t(rng()%4);
    const unsigned w=studio::width(lib.fixtures[1].profile),a=lib.fixtures[1].address;
    verify(studio::patchValid(lib)==(w && a>=5 && a+w-1<=512));
  }
#undef verify
}
