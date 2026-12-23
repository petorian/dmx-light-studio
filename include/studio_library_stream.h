#pragma once
#include "json_stream_index.h"
#include <functional>
namespace studio {
template<class Output> bool writeLibraryStream(Output& file,const Library& value,bool envelope=true){
  if(!valid(value))return false;
  DynamicJsonDocument doc(16000);bool ok=!envelope||file.print("{\"schema\":11")==12;
  auto array=[&](const char* key,unsigned count,const std::function<void(unsigned)>& emit){const auto prefix=std::string(",\"")+key+"\":[";ok=ok&&file.print(prefix.c_str())==prefix.size();for(unsigned i=0;i<count&&ok;++i){if(i)ok=file.print(',')==1;doc.clear();emit(i);ok=ok&&!doc.overflowed()&&serializeJson(doc,file)==measureJson(doc);}ok=ok&&file.print(']')==1;};
  array("sequences",sequenceCount,[&](unsigned i){if(value.sequences[i].used)writeSequence(doc.to<JsonObject>(),value.sequences[i]);});
  array("movements",movementCount,[&](unsigned i){if(value.movements[i].used)writeMovement(doc.to<JsonObject>(),value.movements[i]);});
  array("pads",padCount,[&](unsigned i){writePad(doc.to<JsonObject>(),value.pads[i]);});
  array("presets",colors::count,[&](unsigned i){if(value.presets[i].used){auto o=doc.to<JsonObject>();o["name"]=value.presets[i].name;auto a=o.createNestedArray("values");for(auto v:value.presets[i].values)a.add(v);}});
  array("profiles",fixtures::customCount,[&](unsigned i){if(!value.profiles[i].definition.empty())doc.set(value.profiles[i].definition);});
  array("fixtures",fixtureCount,[&](unsigned i){const auto& f=value.fixtures[i];if(f.used){auto o=doc.to<JsonObject>();o["name"]=f.name;o["address"]=f.address;o["profile"]=f.profile;}});
  array("scenes",sceneCount,[&](unsigned i){const auto& s=value.scenes[i];if(s.used){auto o=doc.to<JsonObject>();o["name"]=s.name;o["maskHex"]=maskHex(s.mask);std::string hex;hex.reserve(1024);constexpr char digits[]="0123456789abcdef";for(unsigned c=1;c<=512;++c){hex+=digits[s.values[c]>>4];hex+=digits[s.values[c]&15];}o["valuesHex"]=hex;}});
  array("chases",showCount,[&](unsigned i){if(value.shows[i].used)writeShow(doc.to<JsonObject>(),value.shows[i]);});
  return ok&&file.print('}')==1;
}
template<class Input> bool readLibraryStream(Input& file,Library& lib,unsigned schema,const char** stage=nullptr){
  for(auto& p:lib.profiles)p=fixtures::Profile{};for(auto& f:lib.fixtures)f.used=false;for(auto& s:lib.scenes)s.used=false;for(auto& s:lib.shows)s.used=false;lib.sequences={};lib.movements={};lib.pads={};lib.presets=colors::defaults();
  auto report=[stage](const char* name){if(stage)*stage=name;};
  report("file structure");
  jsonstream::Index index;if(!jsonstream::index(file,index))return false;DynamicJsonDocument item(16000);unsigned count=0,value=0;
  const unsigned profileCount=schema<10?fixtures::customCount-1:fixtures::customCount;
  report("fixture profiles");
  if(schema>=2){
    const bool profilesOk=jsonstream::array(file,index,"profiles",item,count,[&](JsonVariantConst v,unsigned i){
      if(i>=profileCount)return false;
      if(v.isNull())return true;
      if(!v.is<const char*>())return false;
      const auto encoded=v.as<JsonString>();
      if(encoded.size()>fixtures::maxProfileBytes||encoded.size()!=std::strlen(encoded.c_str()))return false;
      // Preserve the encoded string before reusing the item document for its JSON.
      const std::string definition(encoded.c_str(),encoded.size());
      report("fixture profile JSON");
      if(deserializeJson(item,definition,DeserializationOption::NestingLimit(6)))return false;
      report("fixture profile definition");
      if(!fixtures::read(item.as<JsonVariantConst>(),lib.profiles[i]))return false;
      report("fixture profiles");
      return true;
    });
    if(!profilesOk||count!=profileCount)return false;
  }
  if(schema<10&&!seedEuroliteProfile(lib))return false;
  report("fixture patch");
  if(!jsonstream::array(file,index,"fixtures",item,count,[&](JsonVariantConst v,unsigned i){if(i>=8)return false;auto& f=lib.fixtures[i];if(v.isNull())return true;if(!studio::label(v["name"],f.name)||!studio::integer(v["profile"],schema==1?2:fixtures::lastCustom,value))return false;f.profile=uint8_t(value);if(!studio::integer(v["address"],512,value)||!value)return false;f.address=uint16_t(value);f.used=true;return true;})||count!=8||!studio::patchValid(lib))return false;
  report("scenes");
  if(!jsonstream::array(file,index,"scenes",item,count,[&](JsonVariantConst v,unsigned i){return i<studio::sceneCount&&studio::readStoredScene(v,lib.scenes[i],schema>=5);})||(count!=12&&count!=studio::sceneCount))return false;const unsigned scenes=count;
  report("chases");
  if(!jsonstream::array(file,index,"chases",item,count,[&](JsonVariantConst v,unsigned i){return i<studio::showCount&&(v.isNull()||studio::readShow(v,lib,lib.shows[i]));})||!((scenes==12&&count==4)||(scenes==studio::sceneCount&&count==studio::showCount)))return false;
  report("presets");
  if(schema>=3||index.find("presets")){lib.presets={};if(!jsonstream::array(file,index,"presets",item,count,[&](JsonVariantConst v,unsigned i){return i<colors::count&&(v.isNull()||studio::readPreset(v,lib.presets[i]));})||count!=colors::count)return false;}
  report("movements");
  if(schema>=6||index.find("movements")){if(!jsonstream::array(file,index,"movements",item,count,[&](JsonVariantConst v,unsigned i){return i<studio::movementCount&&(v.isNull()||studio::readMovement(v,lib,lib.movements[i]));})||count!=studio::movementCount)return false;}
  report("shows");
  if(schema>=8||index.find("sequences")){if(!jsonstream::array(file,index,"sequences",item,count,[&](JsonVariantConst v,unsigned i){return i<studio::sequenceCount&&(v.isNull()||studio::readSequence(v,lib,lib.sequences[i]));})||count!=studio::sequenceCount)return false;}
  report("pads");
  if(schema>=4||index.find("pads")){if(!jsonstream::array(file,index,"pads",item,count,[&](JsonVariantConst v,unsigned i){return i<studio::padCount&&studio::readPad(v,lib.pads[i],schema<10);})||count!=studio::padCount)return false;}else studio::defaultPads(lib);
  report("library references");
  return studio::valid(lib);
}
}
