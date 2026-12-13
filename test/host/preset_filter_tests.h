#pragma once
#include "backup_model.h"
#include "portal_protocol.h"
inline void presetFilterTests(void (*checked)(bool,int)) {
#define Q(value) checked((value),__LINE__)
  settings::Config cfg;uint8_t source[]={192,168,173,165};
  Q(settings::sourceAllowed(cfg,source));std::memcpy(cfg.allowedSource,source,4);Q(settings::valid(cfg));Q(settings::sourceAllowed(cfg,source));
  for(unsigned byte=0;byte<4;++byte)for(unsigned value=0;value<256;++value){uint8_t peer[4];std::memcpy(peer,source,4);peer[byte]=uint8_t(value);Q(settings::sourceAllowed(cfg,peer)==(value==source[byte]));}
  cfg.allowedSource[0]=224;Q(!settings::valid(cfg));cfg.allowedSource[0]=127;Q(!settings::valid(cfg));cfg.allowedSource[0]=0;Q(!settings::valid(cfg));std::memset(cfg.allowedSource,0,4);Q(settings::valid(cfg));
  settings::Config old;std::strcpy(old.ssid,"Test");std::strcpy(old.password,"examplepassword");std::memcpy(old.allowedSource,source,4);
  auto configure=[&](const std::string& ip){std::string text="ssid=Test&password=&hostname=dmx-controller&universe=0&timeout=2500&loss=0&static=0&artnetSource="+ip;portal::Form f;settings::Config result;return portal::form(text.data(),text.size(),f)&&portal::configure(f,old,result)&&settings::valid(result);};
  Q(configure("192.0.2.165"));Q(configure(""));Q(!configure("224.0.0.1"));Q(!configure("999.1.1.1"));Q(!configure("0.0.0.0"));Q(!configure("192.168.1.0%2F24"));
  DynamicJsonDocument doc(4096);auto defaults=colors::defaults();studio::writePresets(doc.to<JsonArray>(),defaults);colors::Presets parsed{};Q(studio::readPresets(doc.as<JsonVariantConst>(),parsed));Q(std::strcmp(parsed[0].name,"Red")==0&&parsed[0].values[0]==255);
  doc[0]["values"][0]=256;Q(!studio::readPresets(doc.as<JsonVariantConst>(),parsed));doc[0]["values"][0]=-1;Q(!studio::readPresets(doc.as<JsonVariantConst>(),parsed));doc[0]["values"][0]=0.5;Q(!studio::readPresets(doc.as<JsonVariantConst>(),parsed));doc[0]["values"][0]="9";Q(!studio::readPresets(doc.as<JsonVariantConst>(),parsed));doc[0]["values"][0]=9;
  doc[0]["name"]="";Q(!studio::readPresets(doc.as<JsonVariantConst>(),parsed));doc[0]["name"]="Warm";Q(studio::readPresets(doc.as<JsonVariantConst>(),parsed));doc[1]=nullptr;Q(studio::readPresets(doc.as<JsonVariantConst>(),parsed)&&!parsed[1].used);doc.as<JsonArray>().remove(7);Q(!studio::readPresets(doc.as<JsonVariantConst>(),parsed));
  auto s=std::make_unique<backup::Snapshot>();std::memcpy(s->network.allowedSource,source,4);s->library.presets[0]=parsed[0];s->library.presets[1].used=false;
  DynamicJsonDocument archive(backup::jsonCapacity);backup::write(archive.to<JsonObject>(),*s);auto out=std::make_unique<backup::Snapshot>();Q(backup::read(archive.as<JsonObjectConst>(),*out));Q(std::memcmp(out->network.allowedSource,source,4)==0);Q(!out->library.presets[1].used&&std::strcmp(out->library.presets[0].name,"Warm")==0);
  archive["network"]["allowedSource"][0]=240;Q(!backup::read(archive.as<JsonObjectConst>(),*out));archive["network"]["allowedSource"][0]=192;archive.remove("presets");Q(!backup::read(archive.as<JsonObjectConst>(),*out));
  archive["schema"]=2;Q(backup::read(archive.as<JsonObjectConst>(),*out));Q(settings::ipNumber(out->network.allowedSource)==0&&out->library.presets[1].used);archive.remove("profiles");archive["schema"]=1;Q(backup::read(archive.as<JsonObjectConst>(),*out));
#undef Q
}
