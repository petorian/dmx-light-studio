#pragma once
#include "backup_model.h"
#include <type_traits>
inline void profileTests(void (*checked)(bool,int)) {
#define P(value) checked((value),__LINE__)
  static_assert(std::is_trivially_copyable<studio::LegacyLibrary>::value,"Legacy binary migration must remain POD");
  DynamicJsonDocument doc(16000);
  const char* json=R"({"manufacturer":"Test","model":"Example","mode":"2CH","reviewed":false,"channels":[{"name":"Light","function":"dimmer","default":0,"fade":true},{"name":"Fog","function":"fog","default":0,"fade":false,"ranges":[{"min":0,"max":9,"name":"Off"},{"min":10,"max":255,"name":"Output"}]}]})";
  P(!deserializeJson(doc,json)); fixtures::Profile profile;
  P(fixtures::read(doc.as<JsonVariantConst>(),profile)); P(profile.count==2 && !profile.reviewed); P(profile.channels[0].fade && !profile.channels[1].fade);
  studio::Library lib; lib.profiles[0]=profile;
  auto& f=lib.fixtures[0]; f.used=true;f.profile=3;f.address=1;std::strcpy(f.name,"Custom");
  P(studio::width(3,lib)==2);P(studio::patchValid(lib));
  auto& scene=lib.scenes[0];scene.used=true;std::strcpy(scene.name,"Look");scene.values[1]=100;scene.values[2]=200;
  P(!studio::sceneValid(lib,scene));
  doc["reviewed"]=true;P(fixtures::read(doc.as<JsonVariantConst>(),lib.profiles[0]));P(studio::valid(lib));
  auto& show=lib.shows[0]; show.used=true;std::strcpy(show.name,"Chase");show.count=1;show.steps[0]={0,1000,1000};
  studio::Player player;dmx::Frame zero{};P(player.start(lib,0,zero,0));player.update(lib,500);P(player.frame[1]==50 && player.frame[2]==0);player.update(lib,1000);P(player.frame[1]==100 && player.frame[2]==200);
  auto moved=f; moved.address=2;P(studio::repatch(lib,0,moved));P(scene.values[1]==0 && scene.values[2]==100 && scene.values[3]==200);P(studio::valid(lib));
  auto changed=moved;changed.profile=0;P(!studio::repatch(lib,0,changed));P(lib.fixtures[0].profile==3 && scene.values[3]==200);
  lib.fixtures[1]=moved;lib.fixtures[1].address=10;P(studio::patchValid(lib));moved.address=10;P(!studio::repatch(lib,0,moved));P(lib.fixtures[0].address==2);
  studio::Fixture removed;P(studio::repatch(lib,0,removed));P(scene.values[2]==0 && scene.values[3]==0 && studio::valid(lib));
  moved.address=512;P(!studio::repatch(lib,0,moved));moved.address=1;P(studio::repatch(lib,0,moved));
  doc["channels"][1]["fade"]=true;P(!fixtures::read(doc.as<JsonVariantConst>(),profile));doc["channels"][1]["fade"]=false;
  doc["channels"][1]["ranges"][1]["min"]=5;P(!fixtures::read(doc.as<JsonVariantConst>(),profile));doc["channels"][1]["ranges"][1]["min"]=10;
  doc["channels"][0]["default"]=256;P(!fixtures::read(doc.as<JsonVariantConst>(),profile));doc["channels"][0]["default"]=0;
  doc["channels"][0]["function"]="laser-invented";P(!fixtures::read(doc.as<JsonVariantConst>(),profile));doc["channels"][0]["function"]="dimmer";
  doc["reviewed"]="true";P(!fixtures::read(doc.as<JsonVariantConst>(),profile));doc["reviewed"]=true;
  auto snapshot=std::make_unique<backup::Snapshot>();snapshot->library=lib;
  DynamicJsonDocument archive(backup::jsonCapacity);backup::write(archive.to<JsonObject>(),*snapshot);
  auto decoded=std::make_unique<backup::Snapshot>();P(backup::read(archive.as<JsonObjectConst>(),*decoded));P(decoded->library.profiles[0].definition==lib.profiles[0].definition);
  // Schema 1 cannot resolve custom IDs; ordinary 0.9.0 archives remain readable.
  archive["schema"]=1;P(!backup::read(archive.as<JsonObjectConst>(),*decoded));
  snapshot->library=studio::Library{};backup::write(archive.to<JsonObject>(),*snapshot);archive["schema"]=1;archive.remove("profiles");P(backup::read(archive.as<JsonObjectConst>(),*decoded));
  // Fill the complete profile budget plus the maximum scene/name library.
  auto stress=std::make_unique<backup::Snapshot>();auto& sf=stress->library.fixtures[0];sf.used=true;std::strcpy(sf.name,"Ayra");
  for(unsigned i=0;i<512;++i) std::snprintf(stress->layout.names[i],25,"Unique channel %03u abcde",i);
  for(auto& sc:stress->library.scenes) {sc.used=true;std::strcpy(sc.name,"Scene");}
  for(auto& sh:stress->library.shows) {sh.used=true;std::strcpy(sh.name,"Chase");sh.count=16;}
  size_t total=0;
  for(unsigned i=0;i<4;++i) {
    P(!deserializeJson(doc,json));doc["reviewed"]=true;auto ranges=doc["channels"][0].to<JsonObject>().createNestedArray("ranges");
    doc["channels"][0]["name"]="Light";doc["channels"][0]["function"]="dimmer";doc["channels"][0]["default"]=0;doc["channels"][0]["fade"]=true;
    for(unsigned j=0;j<20;++j) {auto range=ranges.createNestedObject();range["min"]=j;range["max"]=j;range["name"]=std::string(45,char('a'+i))+std::to_string(j);}
    fixtures::Profile p;P(fixtures::read(doc.as<JsonVariantConst>(),p));
    if(total+p.definition.size()<=fixtures::catalogBytes) {total+=p.definition.size();stress->library.profiles[i]=std::move(p);}
  }
  P(total>6000 && fixtures::valid(stress->library.profiles));
  backup::write(archive.to<JsonObject>(),*stress);P(!archive.overflowed());P(measureJson(archive)<=backup::maxBytes);P(backup::read(archive.as<JsonObjectConst>(),*decoded));
  control::Engine e;e.fixtureWidth=0;e.setMode(control::Mode::Manual,0);P(!e.rgbw(255,0,0,0));e.setMode(control::Mode::Automatic,0);P(e.output(0)==zero);
#undef P
}
