#pragma once
#include "studio_model.h"
#define ARDUINOJSON_ENABLE_STD_STRING 1
#include <ArduinoJson.h>
namespace studio {
inline bool integer(JsonVariantConst v,unsigned max,unsigned& out) {
  if (!v.is<unsigned>() || v.as<unsigned>()>max) return false;
  out=v.as<unsigned>(); return true;
}
inline bool label(JsonVariantConst v,char* out) {
  if (!v.is<const char*>() || !nameValid(v.as<const char*>()) || v.as<JsonString>().size()!=std::strlen(v.as<const char*>())) return false;
  std::strcpy(out,v.as<const char*>()); return true;
}
inline bool readPreset(JsonVariantConst json,colors::Preset& preset) {
  colors::Preset next; auto values=json["values"].as<JsonArrayConst>(); unsigned value=0;
  if(!label(json["name"],next.name) || values.size()!=4) return false;
  for(unsigned i=0;i<4;++i) { if(!integer(values[i],255,value)) return false; next.values[i]=uint8_t(value); }
  next.used=true; preset=next; return true;
}
inline bool readPresets(JsonVariantConst json,colors::Presets& presets) {
  if(!json.is<JsonArrayConst>() || json.size()!=colors::count) return false;
  colors::Presets next{};
  for(unsigned i=0;i<colors::count;++i) if(!json[i].isNull() && !readPreset(json[i],next[i])) return false;
  presets=next; return true;
}
inline void writePresets(JsonArray array,const colors::Presets& presets) {
  for(const auto& p:presets) { if(!p.used) {array.add(nullptr);continue;} auto item=array.createNestedObject();item["name"]=p.name;auto values=item.createNestedArray("values");for(auto v:p.values) values.add(v); }
}
inline bool readScene(JsonVariantConst json,const Library& lib,Scene& scene) {
  Scene next{}; const auto values=json["values"].as<JsonArrayConst>();
  if (!label(json["name"],next.name) || values.size()!=512) return false;
  if(json.containsKey("maskHex") && (!json["maskHex"].is<const char*>() || !decodeMask(json["maskHex"].as<std::string>(),next.mask)))return false;
  unsigned v=0; size_t c=1;
  for (auto item:values) { if (!integer(item,255,v)) return false; next.values[c++]=uint8_t(v); }
  next.used=true; if (!sceneValid(lib,next)) return false; scene=next; return true;
}
inline bool readShow(JsonVariantConst json,const Library& lib,Show& show) {
  Show next{}; const auto steps=json["steps"].as<JsonArrayConst>(); unsigned n=0;
  if (!label(json["name"],next.name) || !integer(json["loops"],999,n) || steps.size()<1 || steps.size()>stepCount) return false;
  next.loops=uint16_t(n);
  for (auto item:steps) {
    auto& s=next.steps[next.count++];
    if (!integer(item["scene"],sceneCount-1,n)) return false;
    s.scene=uint8_t(n);
    if (!integer(item["fade"],600000,n)) return false;
    s.fade=n;
    if (!integer(item["hold"],600000,n) || n<50) return false;
    s.hold=n;
  }
  next.used=true; if (!showValid(lib,next)) return false; show=next; return true;
}
inline void writeScene(JsonObject json,const Scene& s) {
  json["maskHex"]=maskHex(s.mask);
  json["name"]=s.name; auto values=json.createNestedArray("values");
  for (size_t c=1;c<=512;++c) values.add(s.values[c]);
}
inline void writeShow(JsonObject json,const Show& s) {
  json["name"]=s.name; json["loops"]=s.loops; auto steps=json.createNestedArray("steps");
  for (size_t i=0;i<s.count;++i) { auto item=steps.createNestedObject(); item["scene"]=s.steps[i].scene; item["fade"]=s.steps[i].fade; item["hold"]=s.steps[i].hold; }
}
}
