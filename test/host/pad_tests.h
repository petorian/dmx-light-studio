#pragma once
#include "live_pads.h"
#include "backup_model.h"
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
