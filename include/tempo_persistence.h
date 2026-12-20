#pragma once
#include "studio_model.h"

namespace studio {
struct TempoSettings {
  unsigned rate=100, bpm=0, lastBpm=120;
  std::array<uint8_t,showCount> chases{};
  std::array<uint8_t,movementCount> movements{};
};
inline bool validBpm(unsigned bpm) {return bpm>=30&&bpm<=240;}

template<typename Effects,typename Beats>
void writeTempoEffects(JsonArray array,const Effects& effects,const Beats& beats) {
  for(unsigned i=0;i<beats.size();++i) if(effects[i].used&&beats[i]){
    auto item=array.createNestedObject();
    item["slot"]=i;item["name"]=effects[i].name;item["beats"]=beats[i];
  }
}
template<typename Effects,typename Beats>
void readTempoEffects(JsonArrayConst array,const Effects& effects,Beats& beats) {
  for(JsonObjectConst item:array){
    if(!item["slot"].is<unsigned>()||!item["beats"].is<unsigned>())continue;
    const unsigned i=item["slot"], count=item["beats"];
    const char* name=item["name"]|"";
    if(i<beats.size()&&effects[i].used&&count<=16&&std::strcmp(effects[i].name,name)==0)beats[i]=uint8_t(count);
  }
}
inline void writeTempoSettings(JsonObject doc,const Library& library,const TempoSettings& value) {
  doc["schema"]=1;doc["rate"]=value.rate;doc["bpm"]=value.bpm;doc["lastBpm"]=value.lastBpm;
  writeTempoEffects(doc.createNestedArray("chases"),library.shows,value.chases);
  writeTempoEffects(doc.createNestedArray("movements"),library.movements,value.movements);
}
inline TempoSettings readTempoSettings(JsonObjectConst doc,const Library& library) {
  TempoSettings result;
  if((doc["schema"]|0)!=1)return result;
  const unsigned rate=doc["rate"]|0u,bpm=doc["bpm"]|0u,last=doc["lastBpm"]|0u;
  if(rate>=25&&rate<=400)result.rate=rate;
  if(validBpm(bpm))result.bpm=bpm;
  if(validBpm(last))result.lastBpm=last;
  readTempoEffects(doc["chases"].as<JsonArrayConst>(),library.shows,result.chases);
  readTempoEffects(doc["movements"].as<JsonArrayConst>(),library.movements,result.movements);
  return result;
}
}
