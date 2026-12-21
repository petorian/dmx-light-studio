#pragma once
#include "studio_json.h"
#include "fixture_examples.h"
namespace studio {
inline void writePad(JsonObject o,const Pad& p) {
  o["name"]=p.name;o["kind"]=unsigned(p.kind);o["target"]=p.target;o["color"]=p.color;
  if(p.kind==PadKind::Fog){o["fogOffset"]=p.channelOffset;o["fogMs"]=p.fogMs;}
  if(p.kind==PadKind::Trigger){
    o["triggerOffset"]=p.channelOffset;
    if(p.selectorOffset!=noSelector){
      o["selectorOffset"]=p.selectorOffset;
      o["selectorValue"]=p.selectorValue;
    }
    if(p.triggerDelayMs)o["triggerDelayMs"]=p.triggerDelayMs;
  }
}
inline bool readPad(JsonVariantConst o,Pad& p,bool legacyTrigger=false) {
  unsigned v=0;
  if(!o.is<JsonObjectConst>() || !o["name"].is<const char*>()) return false;
  const auto name=o["name"].as<JsonString>();
  if(name.size()>24 || name.size()!=std::strlen(name.c_str()) || !control::validLabel(name.c_str())) return false;
  std::strcpy(p.name,name.c_str());
  if(!integer(o["kind"],unsigned(PadKind::Trigger),v)) return false;
  p.kind=PadKind(v);
  if(!integer(o["target"],sceneCount-1,v)) return false;
  p.target=uint8_t(v);
  if(!integer(o["color"],padColorCount-1,v)) return false;
  p.color=uint8_t(v);
  p.channelOffset=0;
  p.fogMs=0;
  p.selectorOffset=noSelector;p.selectorValue=0;p.triggerDelayMs=0;
  if(p.kind==PadKind::Fog){
    if(!integer(o["fogOffset"],fixtures::maxChannels-1,v))return false;
    p.channelOffset=uint8_t(v);
    if(!integer(o["fogMs"],fogMaxMs,v))return false;
    p.fogMs=uint16_t(v);
  }
  if(p.kind==PadKind::Trigger&&!legacyTrigger){
    if(!integer(o["triggerOffset"],fixtures::maxChannels-1,v))return false;
    p.channelOffset=uint8_t(v);
    if(o.containsKey("selectorOffset")||o.containsKey("selectorValue")){
      if(!integer(o["selectorOffset"],fixtures::maxChannels-1,v))return false;
      p.selectorOffset=uint8_t(v);
      if(!integer(o["selectorValue"],255,v))return false;
      p.selectorValue=uint8_t(v);
    }
    if(o.containsKey("triggerDelayMs")){
      if(!integer(o["triggerDelayMs"],triggerMaxDelayMs,v))return false;
      p.triggerDelayMs=uint16_t(v);
    }
  }
  return padValid(p);
}
inline void writeMovement(JsonObject o,const Movement& m) {
  o["name"]=m.name;o["fixture"]=m.fixture;o["pattern"]=m.pattern;o["spread"]=m.spread;o["cycle"]=m.cycle;o["reverse"]=m.reverse;o["low"]=m.low;o["high"]=m.high;
  auto channels=o.createNestedArray("offsets");for(unsigned i=0;i<m.count;++i)channels.add(m.offsets[i]);
  if(m.custom){auto limits=o.createNestedArray("limits");for(unsigned i=0;i<m.count;++i){if(!(m.custom&(1u<<i)))limits.add(nullptr);else{auto v=limits.createNestedArray();v.add(m.from[i]);v.add(m.to[i]);}}}
}
inline bool readMovement(JsonVariantConst o,const Library& lib,Movement& m) {
  if(!o.is<JsonObjectConst>()||!label(o["name"],m.name)||!o["reverse"].is<bool>())return false;
  unsigned v=0;
  if(!integer(o["fixture"],fixtureCount-1,v))return false;
  m.fixture=uint8_t(v);
  if(!integer(o["pattern"],2,v))return false;
  m.pattern=uint8_t(v);
  if(!integer(o["spread"],100,v))return false;
  m.spread=uint8_t(v);
  if(!integer(o["low"],255,v))return false;
  m.low=uint8_t(v);
  if(!integer(o["high"],255,v))return false;
  m.high=uint8_t(v);
  if(!integer(o["cycle"],120000,v))return false;
  m.cycle=v;m.reverse=o["reverse"].as<bool>();
  auto channels=o["offsets"].as<JsonArrayConst>();if(!o["offsets"].is<JsonArrayConst>()||!channels.size()||channels.size()>movementChannels)return false;
  m.count=uint8_t(channels.size());
  for(unsigned i=0;i<m.count;++i){if(!integer(channels[i],31,v))return false;m.offsets[i]=uint8_t(v);}
  m.custom=0;
  if(o.containsKey("limits")){auto limits=o["limits"].as<JsonArrayConst>();if(!o["limits"].is<JsonArrayConst>()||limits.size()!=m.count)return false;
    for(unsigned i=0;i<m.count;++i)if(!limits[i].isNull()){auto a=limits[i].as<JsonArrayConst>();unsigned low=0,high=0;if(!limits[i].is<JsonArrayConst>()||a.size()!=2||!integer(a[0],255,low)||!integer(a[1],255,high))return false;m.custom|=uint16_t(1u<<i);m.from[i]=uint8_t(low);m.to[i]=uint8_t(high);}}
  m.used=true;return movementValid(lib,m);
}
inline bool readStoredScene(JsonVariantConst item,Scene& scene,bool requireMask=true){
  scene.used=false;scene.values.fill(0);if(item.isNull())return true;
  if(!label(item["name"],scene.name)||!item["valuesHex"].is<const char*>())return false;scene.mask=allChannels();
  if((requireMask||item.containsKey("maskHex"))&&(!item["maskHex"].is<const char*>()||!decodeMask(item["maskHex"].as<std::string>(),scene.mask)))return false;
  const auto hex=item["valuesHex"].as<JsonString>();if(hex.size()!=1024||std::strlen(hex.c_str())!=1024)return false;
  auto digit=[](char c)->int{return c>='0'&&c<='9'?c-'0':c>='a'&&c<='f'?c-'a'+10:-1;};
  for(unsigned c=0;c<512;++c){int a=digit(hex.c_str()[c*2]),b=digit(hex.c_str()[c*2+1]);if(a<0||b<0)return false;scene.values[c+1]=uint8_t(a*16+b);}scene.used=true;return true;
}
inline void writeSequence(JsonObject o,const Sequence& s){o["name"]=s.name;auto steps=o.createNestedArray("steps");for(unsigned i=0;i<s.count;++i){auto c=steps.createNestedObject();c["seconds"]=s.cues[i].seconds;if(s.cues[i].description[0])c["description"]=s.cues[i].description;auto actions=c.createNestedArray("actions");for(unsigned j=0;j<s.cues[i].count;++j){const auto a=cueAction(s.cues[i],j);auto item=actions.createNestedObject();item["kind"]=a.kind;item["target"]=a.target;}}}
inline bool readSequence(JsonVariantConst o,const Library& lib,Sequence& s){
  Sequence next;if(!o.is<JsonObjectConst>()||!label(o["name"],next.name)||!o["steps"].is<JsonArrayConst>())return false;
  const auto steps=o["steps"].as<JsonArrayConst>();if(!steps.size()||steps.size()>cueCount)return false;next.count=uint8_t(steps.size());next.used=true;
  for(unsigned i=0;i<steps.size();++i){auto& cue=next.cues[i];unsigned d=0;if(!integer(steps[i]["seconds"],3600,d)||!d)return false;cue.seconds=uint16_t(d);
    if(steps[i].containsKey("description")){
      const auto description=steps[i]["description"].as<JsonString>();
      if(description.isNull()||description.size()>cueDescriptionBytes||description.size()!=std::strlen(description.c_str()))return false;
      for(size_t j=0;j<description.size();++j)if(static_cast<unsigned char>(description.c_str()[j])<32)return false;
      std::memcpy(cue.description,description.c_str(),description.size());
    }
    const bool multiple=steps[i].containsKey("actions");const auto actions=steps[i]["actions"].as<JsonArrayConst>();if(multiple&&(!steps[i]["actions"].is<JsonArrayConst>()||!actions.size()||actions.size()>cueActionCount||steps[i].containsKey("kind")||steps[i].containsKey("target")))return false;
    cue.count=multiple?uint8_t(actions.size()):1;for(unsigned j=0;j<cue.count;++j){auto a=multiple?actions[j]:steps[i];unsigned k=0,t=0;if(!integer(a["kind"],3,k)||!k||!integer(a["target"],sceneCount-1,t))return false;if(!j){cue.kind=uint8_t(k);cue.target=uint8_t(t);}else{cue.extra[j-1].kind=uint8_t(k);cue.extra[j-1].target=uint8_t(t);}}
  }if(!sequenceValid(lib,next))return false;s=next;return true;
}
inline void writeLibrary(JsonObject r,const Library& lib) {
  auto sequences=r.createNestedArray("sequences");for(const auto& s:lib.sequences){if(!s.used)sequences.add(nullptr);else writeSequence(sequences.createNestedObject(),s);}
  auto movements=r.createNestedArray("movements");for(const auto& m:lib.movements){if(!m.used)movements.add(nullptr);else writeMovement(movements.createNestedObject(),m);}
  auto pads=r.createNestedArray("pads");for(const auto& p:lib.pads)writePad(pads.createNestedObject(),p);
  writePresets(r.createNestedArray("presets"),lib.presets);
  auto profiles=r.createNestedArray("profiles"); for(const auto& p:lib.profiles) { if(p.definition.empty()) profiles.add(nullptr); else profiles.add(p.definition); }
  auto fixtures=r.createNestedArray("fixtures"); for(const auto& f:lib.fixtures) { if(!f.used) { fixtures.add(nullptr); continue; } auto o=fixtures.createNestedObject(); o["name"]=f.name; o["address"]=f.address; o["profile"]=f.profile; }
  auto scenes=r.createNestedArray("scenes"); for(const auto& scene:lib.scenes) {
    if(!scene.used) { scenes.add(nullptr); continue; } auto o=scenes.createNestedObject(); o["name"]=scene.name;o["maskHex"]=maskHex(scene.mask);
    std::string hex; hex.reserve(1024); constexpr char digits[]="0123456789abcdef";
    for(size_t c=1;c<=512;++c) { hex+=digits[scene.values[c]>>4]; hex+=digits[scene.values[c]&15]; } o["valuesHex"]=hex;
  }
  auto shows=r.createNestedArray("chases"); for(const auto& show:lib.shows) { if(!show.used) shows.add(nullptr); else writeShow(shows.createNestedObject(),show); }
}
inline bool readLibrary(JsonObjectConst r,Library& lib,bool legacy=false,bool requirePresets=false,bool requirePads=false,bool requireMasks=false,bool requireMovements=false) {
  lib.presets=colors::defaults();
  if((requirePresets || r.containsKey("presets")) && !readPresets(r["presets"],lib.presets)) return false;
  for(auto& p:lib.profiles) p=::fixtures::Profile{};
  bool legacyTrigger=legacy;
  if(!legacy) {
    auto profiles=r["profiles"].as<JsonArrayConst>(); legacyTrigger=profiles.size()==::fixtures::customCount-1;
    if(!legacyTrigger&&profiles.size()!=::fixtures::customCount)return false;
    for(unsigned i=0;i<profiles.size();++i) if(!profiles[i].isNull()) {
      if(!profiles[i].is<const char*>() || profiles[i].as<JsonString>().size()>::fixtures::maxProfileBytes || profiles[i].as<JsonString>().size()!=std::strlen(profiles[i].as<const char*>())) return false;
      DynamicJsonDocument doc(16000);
      if(deserializeJson(doc,profiles[i].as<const char*>(),DeserializationOption::NestingLimit(6)) || !::fixtures::read(doc.as<JsonVariantConst>(),lib.profiles[i])) return false;
    }
  }
  if(legacyTrigger&&!seedEuroliteProfile(lib))return false;
  if(!::fixtures::valid(lib.profiles)) return false;
  auto fixtures=r["fixtures"].as<JsonArrayConst>(); auto scenes=r["scenes"].as<JsonArrayConst>(); auto shows=r["chases"].as<JsonArrayConst>(); unsigned v=0;
  if(fixtures.size()!=fixtureCount || !((scenes.size()==sceneCount && shows.size()==showCount)||(scenes.size()==12 && shows.size()==4))) return false;
  for(unsigned i=0;i<fixtureCount;++i) { auto item=fixtures[i]; auto& f=lib.fixtures[i]; f.used=false; if(item.isNull()) continue; if(!label(item["name"],f.name) || !integer(item["profile"],legacy?2: ::fixtures::lastCustom,v)) return false; f.profile=uint8_t(v); if(!integer(item["address"],512,v)) return false; f.address=uint16_t(v); f.used=true; }
  if(!patchValid(lib)) return false;
  for(unsigned i=0;i<sceneCount;++i) { auto item=scenes[i]; auto& scene=lib.scenes[i]; scene.used=false; scene.values.fill(0); if(item.isNull()) continue;
    if(!label(item["name"],scene.name) || !item["valuesHex"].is<const char*>()) return false;
    scene.mask=allChannels();
    if(requireMasks || item.containsKey("maskHex")) {
      if(!item["maskHex"].is<const char*>() || !decodeMask(item["maskHex"].as<std::string>(),scene.mask))return false;
    }
    auto hex=item["valuesHex"].as<JsonString>(); if(hex.size()!=1024 || std::strlen(hex.c_str())!=1024) return false;
    auto digit=[](char c)->int { return c>='0'&&c<='9'?c-'0':c>='a'&&c<='f'?c-'a'+10:-1; };
    for(unsigned c=0;c<512;++c) { int a=digit(hex.c_str()[c*2]),b=digit(hex.c_str()[c*2+1]); if(a<0||b<0) return false; scene.values[c+1]=uint8_t(a*16+b); } scene.used=true;
  }
  for(unsigned i=0;i<showCount;++i) { lib.shows[i].used=false; if(!shows[i].isNull() && !readShow(shows[i],lib,lib.shows[i])) return false; }
  lib.movements={};
  if(requireMovements || r.containsKey("movements")){auto ms=r["movements"].as<JsonArrayConst>();if(!r["movements"].is<JsonArrayConst>()||ms.size()!=movementCount)return false;for(unsigned i=0;i<movementCount;++i)if(!ms[i].isNull()&&!readMovement(ms[i],lib,lib.movements[i]))return false;}
  lib.sequences={};if(r.containsKey("sequences")){auto a=r["sequences"].as<JsonArrayConst>();if(!r["sequences"].is<JsonArrayConst>()||a.size()!=sequenceCount)return false;for(unsigned i=0;i<a.size();++i)if(!a[i].isNull()&&!readSequence(a[i],lib,lib.sequences[i]))return false;}
  if(requirePads || r.containsKey("pads")) {
    auto pads=r["pads"].as<JsonArrayConst>();if(pads.size()!=padCount)return false;
    for(unsigned i=0;i<padCount;++i)if(!readPad(pads[i],lib.pads[i],legacyTrigger))return false;
  } else defaultPads(lib);
  return valid(lib);
}
}
