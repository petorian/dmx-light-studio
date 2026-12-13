#pragma once
#include "show_package.h"
inline void showPackageTests(void (*checked)(bool,int)){
#define SP(v) checked((v),__LINE__)
  studio::Library lib{};auto& f=lib.fixtures[0];f.used=true;f.profile=2;f.address=1;std::strcpy(f.name,"Ayra");
  auto& old=lib.scenes[0];old.used=true;std::strcpy(old.name,"Existing");old.values[1]=100;
  lib.pads[0].kind=studio::PadKind::Scene;lib.pads[0].target=0;
  DynamicJsonDocument doc(12000);
  const char* json=R"({"format":"dmx-light-show","schema":1,"name":"Test show","patch":"2:1;","scenes":[{"id":"red","name":"Color red","channels":{"1":200,"3":255,"4":0}},{"id":"blue","name":"Color blue","channels":{"1":200,"3":0,"4":255}},{"id":"strobe","name":"Strobe","channels":{"2":40}}],"chases":[{"id":"colors","name":"Color chase","loops":0,"steps":[{"scene":"red","fade":1000,"hold":2000},{"scene":"blue","fade":1000,"hold":2000}]}],"pads":[{"name":"Red","kind":"scene","target":"red","color":0},{"name":"Colors","kind":"chase","target":"colors","color":5}]})";
  SP(!deserializeJson(doc,json));studio::Library next{};std::string message;
  SP(studio::showPackage(doc.as<JsonVariantConst>(),lib,next,message));
  SP(!std::strcmp(next.scenes[0].name,"Existing")&&next.scenes[0].values[1]==100);
  SP(next.pads[0].target==0&&next.pads[1].target==1&&next.pads[2].kind==studio::PadKind::Chase);
  SP(next.scenes[1].mask.count()==3&&next.scenes[1].mask[4]&&next.scenes[1].values[4]==0);
  SP(next.shows[0].steps[0].scene==1&&next.shows[0].steps[1].scene==2);
  SP(lib.scenes[1].used==false&&lib.pads[1].kind==studio::PadKind::Empty);
  doc["patch"]="different";SP(!studio::showPackage(doc.as<JsonVariantConst>(),lib,next,message));doc["patch"]="2:1;";
  doc["scenes"][1]["id"]="red";SP(!studio::showPackage(doc.as<JsonVariantConst>(),lib,next,message));doc["scenes"][1]["id"]="blue";
  doc["scenes"][1]["channels"]["4"]=256;SP(!studio::showPackage(doc.as<JsonVariantConst>(),lib,next,message));doc["scenes"][1]["channels"]["4"]=255;
  doc["scenes"][1]["channels"]["8"]=0;SP(!studio::showPackage(doc.as<JsonVariantConst>(),lib,next,message));doc["scenes"][1]["channels"].remove("8");
  doc["scenes"][1]["channels"].remove("4");SP(!studio::showPackage(doc.as<JsonVariantConst>(),lib,next,message));doc["scenes"][1]["channels"]["4"]=255;
  doc["chases"][0]["steps"][0]["scene"]="missing";SP(!studio::showPackage(doc.as<JsonVariantConst>(),lib,next,message));doc["chases"][0]["steps"][0]["scene"]="red";
  doc["pads"][0]["target"]="missing";SP(!studio::showPackage(doc.as<JsonVariantConst>(),lib,next,message));doc["pads"][0]["target"]="red";
  doc["pads"][0]["color"]=8;SP(!studio::showPackage(doc.as<JsonVariantConst>(),lib,next,message));doc["pads"][0]["color"]=0;
  for(auto& scene:lib.scenes)scene=lib.scenes[0];SP(!studio::showPackage(doc.as<JsonVariantConst>(),lib,next,message));
#undef SP
}
