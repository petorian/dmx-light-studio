#pragma once
#include "studio_model.h"
#include "studio_json.h"
#include <iostream>
#include <random>
inline void studioTests(void (*checked)(bool,int)) {
#define verify(v) checked((v),__LINE__)
  {
    auto owner=std::make_unique<studio::Library>();auto& copies=*owner;
    for(unsigned i=0;i<studio::sceneCount;++i){copies.scenes[i].used=true;std::strcpy(copies.scenes[i].name,"Original");copies.scenes[i].values[1]=uint8_t(i);}
    copies.scenes[30]={};copies.scenes[31]={};copies.pads[0].kind=studio::PadKind::Scene;
    std::bitset<studio::sceneCount> selected,created;selected.set(0);selected.set(1);
    verify(studio::duplicateSelection(copies,studio::PadKind::Scene,selected,created));
    verify(created.count()==2&&created[30]&&created[31]);
    verify(copies.scenes[31].values==copies.scenes[1].values&&copies.scenes[31].mask==copies.scenes[1].mask);
    verify(std::strcmp(copies.scenes[0].name,"Original")==0&&std::strcmp(copies.scenes[31].name,"Original copy")==0);
    verify(copies.pads[0].kind==studio::PadKind::Scene);
    verify(!studio::duplicateSelection(copies,studio::PadKind::Scene,selected,created));
    copies.shows[0].used=true;copies.shows[0].count=2;copies.shows[0].steps[1].scene=31;std::strcpy(copies.shows[0].name,"Chase");
    selected.reset(1);verify(studio::duplicateSelection(copies,studio::PadKind::Chase,selected,created));
    verify(created.count()==1&&created[1]&&copies.shows[1].count==2&&copies.shows[1].steps[1].scene==31);
    copies.sequences[0].used=true;copies.sequences[0].count=1;copies.sequences[0].cues[0]=studio::Cue{2,1,7};
    std::strcpy(copies.sequences[0].name,"123456789012345678\xc3\xa9xxxx");
    verify(studio::duplicateSelection(copies,studio::PadKind::Sequence,selected,created));
    verify(copies.sequences[1].count==1&&copies.sequences[1].cues[0].target==1&&copies.sequences[1].cues[0].seconds==7);
    verify(std::strcmp(copies.sequences[1].name,"123456789012345678 copy")==0);
    selected.set(studio::sequenceCount);verify(!studio::duplicateSelection(copies,studio::PadKind::Sequence,selected,created));
    verify(!studio::duplicateSelection(copies,studio::PadKind::Scene,{},created));
  }
  {
    studio::Library bulk{};
    std::bitset<studio::sceneCount> selection;selection.set(0);selection.set(1);
    for(unsigned i=0;i<3;++i){bulk.scenes[i].used=true;bulk.shows[i].used=true;bulk.sequences[i].used=true;}
    bulk.pads[0].kind=studio::PadKind::Scene;bulk.pads[1].kind=studio::PadKind::Chase;bulk.pads[2].kind=studio::PadKind::Sequence;
    bulk.shows[2].count=1;bulk.shows[2].steps[0].scene=1;
    verify(!studio::deleteSelection(bulk,studio::PadKind::Scene,selection));
    verify(bulk.scenes[0].used&&bulk.scenes[1].used&&bulk.pads[0].kind==studio::PadKind::Scene);
    bulk.shows[2].count=0;bulk.sequences[2].count=1;bulk.sequences[2].cues[0]=studio::Cue{1,1,1};
    verify(!studio::deleteSelection(bulk,studio::PadKind::Scene,selection));
    verify(bulk.scenes[0].used&&bulk.scenes[1].used);
    bulk.sequences[2].cues[0]=studio::Cue{2,1,1};
    verify(!studio::deleteSelection(bulk,studio::PadKind::Chase,selection));
    verify(bulk.shows[0].used&&bulk.shows[1].used&&bulk.pads[1].kind==studio::PadKind::Chase);
    bulk.sequences[2].count=0;
    auto invalid=selection;invalid.set(studio::showCount);
    verify(!studio::deleteSelection(bulk,studio::PadKind::Chase,invalid));verify(bulk.shows[0].used);
    verify(!studio::deleteSelection(bulk,studio::PadKind::Scene,{}));
    verify(!studio::deleteSelection(bulk,studio::PadKind::Movement,selection));
    verify(studio::deleteSelection(bulk,studio::PadKind::Scene,selection));
    verify(!bulk.scenes[0].used&&!bulk.scenes[1].used&&bulk.scenes[2].used&&bulk.pads[0].kind==studio::PadKind::Empty);
    verify(studio::deleteSelection(bulk,studio::PadKind::Chase,selection));
    verify(!bulk.shows[0].used&&!bulk.shows[1].used&&bulk.shows[2].used&&bulk.pads[1].kind==studio::PadKind::Empty);
    verify(studio::deleteSelection(bulk,studio::PadKind::Sequence,selection));
    verify(!bulk.sequences[0].used&&!bulk.sequences[1].used&&bulk.sequences[2].used&&bulk.pads[2].kind==studio::PadKind::Empty);
    verify(!studio::deleteSelection(bulk,studio::PadKind::Scene,selection));
  }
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
