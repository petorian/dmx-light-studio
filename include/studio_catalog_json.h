#pragma once
#include "studio_library_json.h"
#include <functional>

namespace studio {
// Reuse a bounded item document instead of allocating the whole library DOM.
inline std::string catalogJson(const Library& store,size_t itemCapacity=16000) {
  DynamicJsonDocument doc(itemCapacity);
  std::string out="{\"schema\":1";
  out.reserve(8192);bool ok=true;
  auto array=[&](const char* key,unsigned count,const std::function<void(unsigned)>& emit){
    out+=",\"";out+=key;out+="\":[";
    for(unsigned i=0;i<count&&ok;++i){
      if(i)out+=',';
      doc.clear();emit(i);
      if(doc.overflowed()){ok=false;break;}
      serializeJson(doc,out);if(out.size()>120000)ok=false;
    }
    out+=']';
  };
  array("sequences",sequenceCount,[&](unsigned i){const auto& s=store.sequences[i];if(s.used){auto o=doc.to<JsonObject>();writeSequence(o,s);o["duration"]=sequenceSeconds(s);o["channels"]=512;}});
  array("pads",padCount,[&](unsigned i){writePad(doc.to<JsonObject>(),store.pads[i]);});
  array("presets",colors::count,[&](unsigned i){const auto& p=store.presets[i];if(p.used){auto o=doc.to<JsonObject>();o["name"]=p.name;auto v=o.createNestedArray("values");for(auto n:p.values)v.add(n);}});
  array("movements",movementCount,[&](unsigned i){const auto& m=store.movements[i];if(m.used){auto o=doc.to<JsonObject>();writeMovement(o,m);o["channels"]=m.count;}});
  array("fixtures",fixtureCount,[&](unsigned i){const auto& f=store.fixtures[i];if(f.used){auto o=doc.to<JsonObject>();o["name"]=f.name;o["address"]=f.address;o["profile"]=f.profile;}});
  array("scenes",sceneCount,[&](unsigned i){const auto& s=store.scenes[i];if(s.used){auto o=doc.to<JsonObject>();o["name"]=s.name;o["maskHex"]=maskHex(s.mask);o["channels"]=s.mask.count();}});
  array("shows",showCount,[&](unsigned i){const auto& s=store.shows[i];if(s.used){auto o=doc.to<JsonObject>();writeShow(o,s);o["maskHex"]=maskHex(store.scenes[s.steps[0].scene].mask);o["channels"]=store.scenes[s.steps[0].scene].mask.count();}});
  out+='}';return ok?out:std::string{};
}
}
