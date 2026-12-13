#pragma once
#include "live_pads.h"
#include "studio_library_json.h"
inline void capabilityTests(void (*checked)(bool,int)) {
#define C(v) checked((v),__LINE__)
  auto owned=std::make_unique<studio::Library>();auto& lib=*owned;
  DynamicJsonDocument doc(16000);
  C(!deserializeJson(doc,R"({"manufacturer":"Example","model":"Multi head","mode":"12CH","reviewed":true,"channels":[
    {"name":"Main R","function":"red","default":0,"fade":true,"group":"Main"},
    {"name":"Main G","function":"green","default":0,"fade":true,"group":"Main"},
    {"name":"Main B","function":"blue","default":0,"fade":true,"group":"Main"},
    {"name":"Ring R","function":"red","default":0,"fade":true,"group":"Ring"},
    {"name":"Ring G","function":"green","default":0,"fade":true,"group":"Ring"},
    {"name":"Ring B","function":"blue","default":0,"fade":true,"group":"Ring"},
    {"name":"White","function":"white","default":0,"fade":true,"group":"Ring"},
    {"name":"Mirror","function":"position","default":127,"fade":false,"position":{"min":20,"max":200,"fine":9}},
    {"name":"Mirror fine","function":"generic","default":0,"fade":false},
    {"name":"Another axis","function":"pan","default":127,"fade":false},
    {"name":"Reset","function":"control","default":0,"fade":false},
    {"name":"Colors","function":"colorwheel","default":0,"fade":false,"ranges":[{"min":0,"max":20,"name":"Open"},{"min":21,"max":40,"name":"Red"}]}]})"));
  C(fixtures::read(doc.as<JsonVariantConst>(),lib.profiles[0]));
  auto& f=lib.fixtures[0];f.used=true;f.profile=3;f.address=500;std::strcpy(f.name,"Generic device");C(studio::valid(lib));
  C(lib.profiles[0].channels[0].group==1&&lib.profiles[0].channels[3].group==2);
  control::Engine e;e.mode=control::Mode::Manual;e.manual.fill(77);
  C(studio::fixtureColor(lib,e,0,1,{{255,2,3,4}}));C(e.manual[500]==255&&e.manual[501]==2&&e.manual[502]==3&&e.manual[503]==77&&e.manual[507]==77);
  C(studio::fixtureColor(lib,e,0,0,{{1,2,3,4}},7));C(e.manual[500]==1&&e.manual[503]==1&&e.manual[506]==77&&e.manual[510]==77);
  C(studio::fixtureColor(lib,e,0,2,{{0,0,0,99}},8));C(e.manual[506]==99&&e.manual[503]==1);
  const auto original=e.manual;C(!studio::fixtureColor(lib,e,0,3,{{1,2,3,4}}));C(!studio::fixtureColor(lib,e,8,0,{{1,2,3,4}}));C(!studio::fixtureColor(lib,e,0,0,{{1,2,3,4}},0));C(e.manual==original);
  e.mode=control::Mode::ArtNet;C(!studio::fixtureColor(lib,e,0,0,{{1,2,3,4}}));C(e.manual==original);
  studio::Movement m;m.used=true;std::strcpy(m.name,"Generic wave");m.count=2;m.offsets[0]=7;m.offsets[1]=9;m.low=20;m.high=200;
  C(studio::movementValid(lib,m));C(studio::positionChannels(lib,0).count()==2);const auto mask=studio::movementMask(lib,m);C(mask.count()==3&&mask[507]&&mask[508]&&mask[509]);
  m.low=0;C(!studio::movementValid(lib,m));m.custom=1;m.from[0]=200;m.to[0]=20;C(studio::movementValid(lib,m));
  C(studio::movementPosition(m,0,0,true)==51400);C(studio::movementPosition(m,0,200000,true)==5140);
  const auto fine=studio::movementPosition(m,0,133300,true);C(fine%257!=0&&fine>=5140&&fine<=51400);
  lib.movements[0]=m;studio::LayerMixer mixer;e.mode=control::Mode::Manual;e.manual[507]=e.manual[508]=0;
  C(mixer.launchMovement(lib,e,m,0,-1,false,false,0));C(e.playback[507]==20&&e.playback[508]==20);mixer.update(lib,e,1333);C(unsigned(e.playback[507])*256+e.playback[508]==fine);C(e.playback[510]==77);
  const auto held=e.playback;const auto instance=mixer.layers[0].instance;C(mixer.stop(lib,e,0,instance,1333));C(e.manual[507]==held[507]&&e.manual[508]==held[508]);
  C(mixer.launchMovement(lib,e,m,0,-1,false,false,0));
  for(uint32_t now=33;now<8u*60*60*1000;now+=33){mixer.update(lib,e,now);if(now%3300==0){const unsigned v=unsigned(e.playback[507])*256+e.playback[508];C(v>=5140&&v<=51400&&e.playback[510]==77);}}
  C(mixer.stopAll(e,false,28800000));
  DynamicJsonDocument archive(49152);studio::writeLibrary(archive.to<JsonObject>(),lib);auto decoded=std::make_unique<studio::Library>();C(studio::readLibrary(archive.as<JsonObjectConst>(),*decoded));C(decoded->movements[0].custom==1&&decoded->movements[0].from[0]==200&&decoded->profiles[0].channels[7].fine==9);
  archive["movements"][0]["limits"][0][0]=201;C(!studio::readLibrary(archive.as<JsonObjectConst>(),*decoded));
  fixtures::Profile changed;doc["channels"][0]["group"]="Top";C(fixtures::read(doc.as<JsonVariantConst>(),changed));C(fixtures::capabilityUpdate(lib.profiles[0],changed));
  doc["channels"][0]["default"]=1;C(fixtures::read(doc.as<JsonVariantConst>(),changed));C(!fixtures::capabilityUpdate(lib.profiles[0],changed));doc["channels"][0]["default"]=0;
  doc["channels"][7]["position"]["fine"]=11;C(fixtures::read(doc.as<JsonVariantConst>(),changed));
  doc["channels"][7]["position"]["fine"]=8;C(!fixtures::read(doc.as<JsonVariantConst>(),changed));
  doc["channels"][7]["position"]["fine"]=1;C(!fixtures::read(doc.as<JsonVariantConst>(),changed));
  doc["channels"][7]["position"]["fine"]=10;C(!fixtures::read(doc.as<JsonVariantConst>(),changed));
  doc["channels"][7]["position"]["fine"]=9;doc["channels"][9]["position"]["min"]=0;doc["channels"][9]["position"]["max"]=255;doc["channels"][9]["position"]["fine"]=9;C(!fixtures::read(doc.as<JsonVariantConst>(),changed));doc["channels"][9].remove("position");
  doc["channels"][7]["position"]["max"]=20;C(!fixtures::read(doc.as<JsonVariantConst>(),changed));doc["channels"][7]["position"]["max"]=200;
  doc["channels"][3]["group"]="Top";C(!fixtures::read(doc.as<JsonVariantConst>(),changed));
  // Repeated unnamed RGB blocks retain distinct groups without model/name recognition.
  for(auto c:doc["channels"].as<JsonArray>())c.remove("group");C(fixtures::read(doc.as<JsonVariantConst>(),changed));C(changed.channels[0].group==1&&changed.channels[3].group==2&&changed.channels[6].group==1);
#undef C
}
