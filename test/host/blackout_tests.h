#pragma once
#include "render_plan.h"
#include "fixture_examples.h"
#include "generated_fixture_examples.h"
#include <memory>
inline void blackoutTests(void (*checked)(bool,int)) {
#define B(v) checked((v),__LINE__)
  auto owned=std::make_unique<studio::Library>();auto& lib=*owned;
  DynamicJsonDocument doc(16000);
  const char* json=R"({"manufacturer":"Test","model":"Moving light","mode":"10CH","reviewed":true,"channels":[{"name":"Pan","function":"pan","default":127,"fade":false,"position":{"min":0,"max":255,"fine":2}},{"name":"Fine","function":"generic","default":0,"fade":false},{"name":"Speed","function":"control","default":40,"fade":false,"blackout":"keep"},{"name":"Rotation","function":"control","default":0,"fade":false,"blackout":"keep"},{"name":"Dimmer","function":"dimmer","default":255,"fade":true},{"name":"Red","function":"red","default":0,"fade":true},{"name":"Shutter","function":"strobe","default":0,"fade":false,"blackout":128},{"name":"Laser","function":"control","default":0,"fade":false,"blackout":0},{"name":"Light macro","function":"control","default":0,"fade":false},{"name":"Auto program","function":"control","default":0,"fade":false}]})";
  B(!deserializeJson(doc,json));B(fixtures::read(doc.as<JsonVariantConst>(),lib.profiles[0]));
  for(unsigned i=0;i<2;++i){auto& f=lib.fixtures[i];f.used=true;f.profile=3;f.address=100+i*100;std::strcpy(f.name,"Moving fixture");}
  lib.fixtures[2].used=true;lib.fixtures[2].profile=0;lib.fixtures[2].address=1;
  lib.fixtures[3].used=true;lib.fixtures[3].profile=2;lib.fixtures[3].address=10;
  const auto policy=studio::blackoutPolicy(lib);
  for(unsigned base:{100u,200u}){B(policy.keep[base]&&policy.keep[base+1]&&policy.keep[base+2]&&policy.keep[base+3]);B(!policy.keep[base+4]&&!policy.keep[base+7]);B(policy.values[base+6]==128);}
  B(!policy.keep[333]); // Unpatched / unknown output retains the conservative zero fallback.
  fixtures::Profile roundtrip;DynamicJsonDocument canonical(16000);B(!deserializeJson(canonical,lib.profiles[0].definition));B(fixtures::read(canonical.as<JsonVariantConst>(),roundtrip));B(roundtrip.channels[2].blackout==-1&&roundtrip.channels[6].blackout==128);
  for(unsigned i:{0u,1u}){doc["channels"][i]["blackout"]=0;B(!fixtures::read(doc.as<JsonVariantConst>(),roundtrip));doc["channels"][i].remove("blackout");}
  for(const char* bad:{"null","false","-1","256","\"wrong\""}){DynamicJsonDocument value(128);B(!deserializeJson(value,bad));doc["channels"][2]["blackout"]=value.as<JsonVariantConst>();B(!fixtures::read(doc.as<JsonVariantConst>(),roundtrip));}
  doc["channels"][2]["blackout"]="keep";B(fixtures::read(doc.as<JsonVariantConst>(),roundtrip));B(fixtures::capabilityUpdate(lib.profiles[0],roundtrip));
  render::Plan p;p.base.fill(190);p.base[0]=0;p.blackoutPolicy=policy;p.blackout=true;p.count=1;
  auto& layer=p.layers[0];layer.movement=true;layer.motion.count=1;layer.motion.low=10;layer.motion.high=240;layer.motion.cycle=4000;layer.axes[0].channel=100;layer.axes[0].fine=101;layer.axes[0].maximum=255;layer.axes[0].origin=32768;
  bool moved=false;auto previous=render::calculate(p,500);
  for(uint32_t now=525;now<60000;now+=25){const auto source=render::calculate(p,now,false),out=render::calculate(p,now);B(out[0]==0);for(unsigned ch=1;ch<=512;++ch)B(out[ch]==(policy.keep[ch]?source[ch]:policy.values[ch]));moved|=out[100]!=previous[100]||out[101]!=previous[101];previous=out;}
  B(moved);const auto expected=render::calculate(p,60200,false);p.blackout=false;B(render::calculate(p,60200)==expected);
  for(auto mode:{control::Mode::Manual,control::Mode::ArtNet,control::Mode::Playback,control::Mode::Scheduled,control::Mode::Automatic}){control::Engine e;e.mode=mode;e.master=255;e.manual.fill(180);e.external.fill(180);e.playback.fill(180);e.blackoutPolicy=policy;e.blackout=true;auto expected=e.sourceOutput(1000);policy.apply(expected);B(e.output(1000)==expected);}
  // After patch removal the previous movement channel must no longer escape blackout.
  lib.fixtures[0].used=false;B(!studio::blackoutPolicy(lib).keep[100]);
  auto examples=std::make_unique<studio::Library>();B(studio::loadExampleProfiles(*examples,fixtureexamples::profiles));
  B(examples->profiles[0].count==4&&examples->profiles[1].count==7&&examples->profiles[2].count==26&&examples->profiles[3].count==0);
  B(fixtures::valid(examples->profiles));B(examples->profiles[2].channels[1].blackout==-1&&examples->profiles[2].channels[19].blackout==0);
  examples->profiles[1]=fixtures::Profile{};B(examples->profiles[1].count==0&&fixtures::valid(examples->profiles));
  auto snap=std::make_unique<backup::Snapshot>();snap->library.profiles=examples->profiles;
  DynamicJsonDocument archive(backup::jsonCapacity);backup::write(archive.to<JsonObject>(),*snap);
  auto restored=std::make_unique<backup::Snapshot>();B(backup::read(archive.as<JsonObjectConst>(),*restored));
  B(restored->library.profiles[2].channels[1].blackout==-1&&restored->library.profiles[1].count==0);
#undef B
}
