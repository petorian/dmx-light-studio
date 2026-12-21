#pragma once
#include "live_pads.h"
#include "backup_model.h"
#include "render_plan.h"
#include "trigger_pad.h"
inline void padTests(void (*checked)(bool,int)) {
#define D(value) checked((value),__LINE__)
  auto owned=std::make_unique<studio::Library>();auto& lib=*owned;
  auto& f=lib.fixtures[0];f.used=true;std::strcpy(f.name,"Left");
  for(unsigned i=0;i<2;++i){auto& scene=lib.scenes[i];scene.used=true;std::strcpy(scene.name,i?"Blue":"Red");scene.values[i?3:1]=255;}
  for(unsigned i=0;i<2;++i){auto& show=lib.shows[i];show.used=true;std::strcpy(show.name,"Chase");show.count=2;show.loops=0;show.steps[0]={uint8_t(i),1000,1000};show.steps[1]={uint8_t(1-i),1000,1000};}
  studio::defaultPads(lib);D(studio::valid(lib));D(lib.pads[0].kind==studio::PadKind::Scene);D(lib.pads[12].kind==studio::PadKind::Chase);D(lib.pads[2].kind==studio::PadKind::Empty);
  // Schema 4 persists pad assignments; schema 1-3 migrate without losing library data.
  auto snapshot=std::make_unique<backup::Snapshot>();snapshot->library=lib;std::strcpy(snapshot->library.pads[1].name,"Custom name");snapshot->library.pads[1].color=7;
  auto restored=std::make_unique<backup::Snapshot>();DynamicJsonDocument doc(backup::jsonCapacity);backup::write(doc.to<JsonObject>(),*snapshot);
  D(!doc.overflowed());D(backup::read(doc.as<JsonObjectConst>(),*restored));D(std::strcmp(restored->library.pads[1].name,"Custom name")==0&&restored->library.pads[1].color==7);
  doc["pads"][1]["kind"]=5;D(!backup::read(doc.as<JsonObjectConst>(),*restored));backup::write(doc.to<JsonObject>(),*snapshot);
  doc["pads"][1]["color"]=8;D(!backup::read(doc.as<JsonObjectConst>(),*restored));backup::write(doc.to<JsonObject>(),*snapshot);
  doc["pads"][1]["name"]=std::string(25,'x');D(!backup::read(doc.as<JsonObjectConst>(),*restored));backup::write(doc.to<JsonObject>(),*snapshot);
  doc["pads"][12]["kind"]=2;doc["pads"][12]["target"]=studio::showCount;D(!backup::read(doc.as<JsonObjectConst>(),*restored));backup::write(doc.to<JsonObject>(),*snapshot);
  doc["pads"][0]["kind"]=true;D(!backup::read(doc.as<JsonObjectConst>(),*restored));backup::write(doc.to<JsonObject>(),*snapshot);
  doc.remove("pads");D(!backup::read(doc.as<JsonObjectConst>(),*restored));doc["schema"]=3;D(backup::read(doc.as<JsonObjectConst>(),*restored));D(restored->library.pads[1].kind==studio::PadKind::Scene&&restored->library.pads[12].kind==studio::PadKind::Chase);D(restored->library.scenes[1].values[3]==255);
  doc["schema"]=2;doc.remove("presets");D(backup::read(doc.as<JsonObjectConst>(),*restored));
  doc["schema"]=1;doc.remove("profiles");D(backup::read(doc.as<JsonObjectConst>(),*restored));
#undef D
}
inline void fogPadTests(void (*checked)(bool,int)) {
#define D(value) checked((value),__LINE__)
  auto owned=std::make_unique<studio::Library>();auto& lib=*owned;
  auto& fixture=lib.fixtures[0];
  fixture.used=true;fixture.address=510;fixture.profile=3;std::strcpy(fixture.name,"Fog machine");
  auto& profile=lib.profiles[0];
  profile.definition="{}";profile.count=3;profile.channels[2].function=fixtures::Function::Fog;
  auto& pad=lib.pads[0];pad.kind=studio::PadKind::Fog;pad.channelOffset=2;pad.fogMs=2600;
  D(studio::padReady(lib,pad)&&studio::fogChannel(lib,pad)==512);
  D(!studio::LayerMixer{}.launchPad(lib,*std::make_unique<control::Engine>(),0,false,false,0));
  StaticJsonDocument<512> doc;studio::writePad(doc.to<JsonObject>(),pad);
  studio::Pad copy;
  D(studio::readPad(doc.as<JsonVariantConst>(),copy)&&copy.fogMs==2600&&copy.channelOffset==2);
  doc["fogMs"]=99;D(!studio::readPad(doc.as<JsonVariantConst>(),copy));
  doc["fogMs"]=60001;D(!studio::readPad(doc.as<JsonVariantConst>(),copy));
  doc["fogMs"]=0;doc["fogOffset"]=1;
  D(studio::readPad(doc.as<JsonVariantConst>(),copy)&&!studio::padReady(lib,copy));

  studio::FogPads fog;
  render::Plan plan;
  plan.effectChannels.set(512);plan.base[512]=200;plan.base[12]=64;
  D(render::calculate(plan,100)[512]==0);
  D(fog.start(0,512,2600,10,100));
  D(!fog.start(1,512,0,20,110));
  fog.renew(0,20,700);
  plan.fogPulses=fog.pulses;
  D(render::calculate(plan,1099)[512]==255);
  D(render::calculate(plan,1100)[512]==0&&render::calculate(plan,1100)[12]==64);
  fog.renew(0,10,1100);
  D(fog.activeMask(1100)==0);
  D(fog.start(0,512,2600,10,1200));
  for(uint32_t now=1400;now<3800;now+=200)fog.renew(0,10,now);
  plan.fogPulses=fog.pulses;
  D(render::calculate(plan,3799)[512]==255&&render::calculate(plan,3800)[512]==0);
  plan.blackout=true;plan.blackoutPolicy.values[512]=255;
  D(render::calculate(plan,3799)[512]==0);
  plan.blackout=false;
  D(fog.start(0,512,0,10,0xffffff00u));
  fog.renew(0,10,0);
  plan.fogPulses=fog.pulses;
  D(render::calculate(plan,999)[512]==255&&render::calculate(plan,1000)[512]==0);
  fog.disconnect(10);plan.fogPulses=fog.pulses;
  D(render::calculate(plan,1)[512]==0);
  auto moved=fixture;moved.address=40;
  D(studio::repatch(lib,0,moved)&&studio::fogChannel(lib,pad)==42);
  moved.used=false;
  D(studio::repatch(lib,0,moved)&&pad.kind==studio::PadKind::Empty);
#undef D
}
inline void confettiPadTests(void (*checked)(bool,int)) {
#define D(value) checked((value),__LINE__)
  auto owned=std::make_unique<studio::Library>();auto& lib=*owned;
  auto& fixture=lib.fixtures[0];
  fixture.used=true;fixture.address=511;fixture.profile=fixtures::firstCustom;
  auto& profile=lib.profiles[0];
  StaticJsonDocument<768> definition;
  D(!deserializeJson(definition,R"({"manufacturer":"Demo","model":"Banner","mode":"2CH","reviewed":true,"channels":[{"name":"Light","function":"dimmer","default":0,"fade":true},{"name":"Unroll","function":"trigger","default":0,"fade":false}]})"));
  D(fixtures::read(definition.as<JsonVariantConst>(),profile));
  std::strcpy(fixture.name,"Confetti");
  auto& pad=lib.pads[3];pad.kind=studio::PadKind::Trigger;pad.channelOffset=1;
  D(studio::valid(lib)&&studio::padReady(lib,pad));
  D(studio::triggerChannel(lib,pad)==512);
  auto wrong=pad;wrong.channelOffset=0;D(!studio::padReady(lib,wrong));
  auto& scene=lib.scenes[0];std::strcpy(scene.name,"Scene");
  scene.values[512]=128;D(!studio::sceneValid(lib,scene));
  scene.values[512]=0;scene.values[511]=128;D(studio::sceneValid(lib,scene));
  DynamicJsonDocument doc(8192);studio::writeLibrary(doc.to<JsonObject>(),lib);
  auto restored=std::make_unique<studio::Library>();
  D(studio::readLibrary(doc.as<JsonObjectConst>(),*restored)&&studio::padReady(*restored,restored->pads[3]));
  doc["profiles"].as<JsonArray>().remove(4);
  doc["fixtures"][0]["profile"]=7;doc["fixtures"][0]["address"]=512;
  doc["pads"][3].remove("triggerOffset");
  D(studio::readLibrary(doc.as<JsonObjectConst>(),*restored)&&studio::triggerChannel(*restored,restored->pads[3])==512);
  D(restored->profiles.back().channels[0].function==fixtures::Function::Trigger);
  restored->fixtures[0].used=false;restored->pads[3]={};restored->profiles.back()={};
  studio::writeLibrary(doc.to<JsonObject>(),*restored);
  D(studio::readLibrary(doc.as<JsonObjectConst>(),*restored)&&restored->profiles.back().definition.empty());
  studio::LayerMixer mixer;
  control::Engine e;
  D(!mixer.launchPad(lib,e,3,false,false,0));

  studio::TriggerPad confetti;
  D(!confetti.fire(11,3,1,512,0));
  const auto token=confetti.arm(11,3,512,100);
  D(token&&confetti.armedPad(100)==3&&!confetti.pulse.active(100));
  D(!confetti.arm(12,3,512,110));
  D(!confetti.fire(12,3,token,512,120));
  D(!confetti.fire(11,4,token,512,130));
  D(!confetti.fire(11,3,token,511,140));
  D(confetti.fire(11,3,token,512,150));
  D(!confetti.fire(11,3,token,512,151)&&confetti.armedPad(151)==-1);
  render::Plan plan;
  plan.effectChannels.set(512);
  plan.base[512]=255;
  plan.base[8]=77;
  plan.triggerPulse=confetti.pulse;
  D(render::calculate(plan,399)[512]==255);
  D(render::calculate(plan,400)[512]==0&&render::calculate(plan,400)[8]==77);
  plan.blackout=true;plan.blackoutPolicy.values[512]=255;
  D(render::calculate(plan,200)[512]==0);
  confetti.disconnect(11);
  D(!confetti.pulse.active(200));
  const auto expired=confetti.arm(11,3,512,300);
  D(expired&&expired!=token);
  confetti.keep(12,3,expired,900);
  D(!confetti.fire(11,3,expired,512,1300));
  const auto timed=confetti.arm(11,3,512,1300);
  for(uint32_t now=1500;now<6300;now+=200)confetti.keep(11,3,timed,now);
  D(confetti.armedPad(6299)==3&&!confetti.fire(11,3,timed,512,6300));
  const auto cancelled=confetti.arm(11,3,512,6300);
  confetti.cancel();
  D(!confetti.fire(11,3,cancelled,512,6301));
  const auto next=confetti.arm(11,3,512,6301);
  D(next!=cancelled&&!confetti.fire(11,3,cancelled,512,6302));
  // The selector is rendered before the pulse and held through the first off frame.
  confetti.cancel();
  const auto selected=confetti.arm(11,3,512,7000);
  D(confetti.fire(11,3,selected,512,7001,511,192,1200));
  D(!confetti.arm(12,4,512,7050));
  studio::TriggerOutput output;
  auto rendered=[&](uint32_t now,uint32_t frames){
    plan.blackout=false;
    plan.triggerPulse=confetti.pulse;
    auto frame=plan.base;frame[511]=17;
    render::applyEffects(plan,frame,now,&output,frames);
    return frame;
  };
  D(rendered(7025,100)[511]==192&&rendered(7025,100)[512]==0);
  D(rendered(7050,101)[512]==0);
  D(rendered(7075,102)[512]==0);
  D(rendered(8025,140)[511]==17&&rendered(8025,140)[512]==0);
  confetti.update(8025);
  const auto retry=confetti.arm(11,3,512,8100);
  D(confetti.fire(11,3,retry,512,8101,511,192,1200));
  D(rendered(8125,150)[512]==0&&rendered(8175,152)[512]==0);
  confetti.keep(11,3,retry,8900);
  D(rendered(9374,200)[512]==0);
  D(rendered(9375,200)[512]==255&&rendered(9375,200)[511]==192);
  D(rendered(9625,210)[512]==0&&rendered(9625,210)[511]==192);
  D(rendered(9675,212)[511]==17);
  confetti.disconnect(11);
  D(rendered(9380,201)[512]==0);
  const auto delayed=confetti.arm(11,3,512,10000);
  D(confetti.fire(11,3,delayed,512,10000,0,0,100));
  D(rendered(10099,220)[512]==0&&rendered(10099,220)[511]==17);
  D(rendered(10100,220)[512]==255&&rendered(10350,230)[512]==0);

  lib.profiles[0].channels[0].function=fixtures::Function::Control;
  pad.selectorOffset=0;pad.selectorValue=192;pad.triggerDelayMs=1200;
  D(studio::selectorChannel(lib,pad)==511&&studio::padReady(lib,pad));
  StaticJsonDocument<512> assignment;
  studio::writePad(assignment.to<JsonObject>(),pad);
  studio::Pad copy;
  D(studio::readPad(assignment.as<JsonVariantConst>(),copy)&&copy.selectorOffset==0&&copy.selectorValue==192&&copy.triggerDelayMs==1200);
  assignment["triggerDelayMs"]=10001;
  D(!studio::readPad(assignment.as<JsonVariantConst>(),copy));
  auto removed=fixture;removed.used=false;
  D(studio::repatch(lib,0,removed)&&pad.kind==studio::PadKind::Empty);
#undef D
}
