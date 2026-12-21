#pragma once
#include "backup_model.h"
inline void backupTests(void (*checked)(bool,int)) {
#define B(value) checked((value),__LINE__)
  auto source=std::make_unique<backup::Snapshot>(); auto target=std::make_unique<backup::Snapshot>();
  auto& s=*source; std::strcpy(s.network.ssid,"Example network"); std::strcpy(s.network.password,"example-only-password");
  auto& fixture=s.library.fixtures[0]; fixture.used=true; std::strcpy(fixture.name,"Front light");
  for(unsigned i=0;i<512;++i) std::strcpy(s.layout.names[i],"Channel name 24chars!!!!");
  for(unsigned i=0;i<studio::sceneCount;++i) { auto& scene=s.library.scenes[i]; scene.used=true; std::strcpy(scene.name,"Scene"); scene.values[1]=uint8_t(i*20); }
  for(auto& show:s.library.shows) { show.used=true; std::strcpy(show.name,"Chase"); show.count=16; for(auto& step:show.steps) { step.scene=11; step.fade=600000;step.hold=600000; } }
  s.plan.target=1798758000; s.plan.consumedThrough=1790000000; s.plan.armed=true;
  DynamicJsonDocument doc(backup::jsonCapacity); backup::write(doc.to<JsonObject>(),s);
  B(!doc.overflowed()); B(measureJson(doc)<=backup::maxBytes);
  std::string serialized; serializeJson(doc,serialized); B(serialized.find("example-only-password")!=std::string::npos);
  B(serialized.find("armed")==std::string::npos); B(serialized.find("admin")==std::string::npos);
  B(backup::read(doc.as<JsonObjectConst>(),*target)); B(!target->plan.armed); B(target->plan.target==s.plan.target); B(target->plan.consumedThrough==s.plan.consumedThrough);
  B(target->library.scenes[11].values[1]==220); B(std::strcmp(target->layout.names[511],s.layout.names[511])==0);
  B(target->library.shows[3].count==16 && target->library.shows[3].steps[15].fade==600000);
  auto invalid=[&](){return !backup::read(doc.as<JsonObjectConst>(),*target);};
  doc["schema"]=12; B(invalid()); doc["schema"]=11;
  doc["network"]["universe"]=-1; B(invalid()); doc["network"]["universe"]=0;
  doc["network"]["timeoutMs"]=0; B(invalid()); doc["network"]["timeoutMs"]=2500;
  doc["fixtures"][0]["profile"]=99; B(invalid()); doc["fixtures"][0]["profile"]=0;
  doc["fixtures"][0]["address"]=511; B(invalid()); doc["fixtures"][0]["address"]=1;
  doc["scenes"][0]["valuesHex"]="00"; B(invalid()); backup::write(doc.to<JsonObject>(),s);
  auto hex=doc["scenes"][0]["valuesHex"].as<std::string>(); hex[0]='z'; doc["scenes"][0]["valuesHex"]=hex; B(invalid()); backup::write(doc.to<JsonObject>(),s);
  hex=doc["scenes"][0]["valuesHex"].as<std::string>(); hex[8]='f'; doc["scenes"][0]["valuesHex"]=hex; B(invalid()); backup::write(doc.to<JsonObject>(),s);
  doc["chases"][0]["steps"][0]["scene"]=studio::sceneCount; B(invalid()); backup::write(doc.to<JsonObject>(),s);
  doc["schedule"]["duration"]=0; B(invalid()); backup::write(doc.to<JsonObject>(),s);
  doc["schedule"]["consumedThrough"]=-1; B(invalid()); backup::write(doc.to<JsonObject>(),s);
  doc["channelNames"].as<JsonArray>().remove(0); B(invalid()); backup::write(doc.to<JsonObject>(),s);
  doc["groups"][0]["first"]=0; B(invalid()); backup::write(doc.to<JsonObject>(),s);
  doc["fixtures"][0]=nullptr; B(invalid()); backup::write(doc.to<JsonObject>(),s);
  B(backup::read(doc.as<JsonObjectConst>(),*target));
  struct Store {
    std::string order; unsigned fail=0;
    bool record(char c) { order+=c; return order.size()!=fail; }
    bool layout(const control::Layout&) { return record('L'); }
    bool library(const studio::Library&) { return record('S'); }
    bool schedule(const schedule::Plan& p) { return !p.armed && record('P'); }
    bool network(const settings::Config&) { return record('N'); }
    bool finish() { return record('F'); }
  };
  for(unsigned fail=1;fail<=5;++fail) { Store store;store.fail=fail;B(!backup::apply(store,*target));B(store.order.size()==fail);store.order.clear();store.fail=0;B(backup::apply(store,*target));B(store.order=="LSPNF"); }
  // Uploaded JSON is bounded and parsed independently, as on the ESP32.
  DynamicJsonDocument parsed(backup::jsonCapacity); B(!deserializeJson(parsed,serialized)); B(backup::read(parsed.as<JsonObjectConst>(),*target));
#undef B
}
