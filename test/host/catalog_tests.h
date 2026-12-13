#pragma once
#include "studio_catalog_json.h"
#include <memory>
#include <cstdio>

inline void catalogTests(void (*checked)(bool,int)) {
  using namespace studio;
  auto lib=std::make_unique<Library>();
  DynamicJsonDocument parsed(150000);
  const auto empty=catalogJson(*lib);
  checked(!deserializeJson(parsed,empty),__LINE__);
  checked(parsed["fixtures"].size()==fixtureCount&&parsed["scenes"].size()==sceneCount&&parsed["shows"].size()==showCount,__LINE__);
  checked(parsed["scenes"][0].isNull()&&parsed["pads"].size()==padCount,__LINE__);
  for(unsigned i=0;i<sceneCount;++i){auto& s=lib->scenes[i];s.used=true;std::snprintf(s.name,sizeof(s.name),"Scene %u",i);s.mask.reset();s.mask.set(i+1);}
  for(unsigned i=0;i<showCount;++i){auto& s=lib->shows[i];s.used=true;s.count=stepCount;std::snprintf(s.name,sizeof(s.name),"Chase %u",i);for(unsigned n=0;n<stepCount;++n)s.steps[n]={uint8_t(n%sceneCount),n*100,1000};}
  for(unsigned i=0;i<sequenceCount;++i){auto& s=lib->sequences[i];s.used=true;s.count=cueCount;std::snprintf(s.name,sizeof(s.name),"Show %u",i);for(auto& c:s.cues){c.count=cueActionCount;c.seconds=60;c.kind=1;c.target=0;for(auto& a:c.extra)a={1,1};}}
  for(unsigned i=0;i<movementCount;++i){auto& m=lib->movements[i];m.used=true;m.count=movementChannels;m.custom=0xffff;std::snprintf(m.name,sizeof(m.name),"Movement %u",i);for(unsigned n=0;n<movementChannels;++n){m.offsets[n]=n;m.from[n]=n;m.to[n]=127;}}
  std::strcpy(lib->scenes[0].name,"Blue \"wash\"");
  const auto full=catalogJson(*lib);checked(!full.empty(),__LINE__);
  checked(!deserializeJson(parsed,full),__LINE__);
  checked(parsed["scenes"][0]["name"]=="Blue \"wash\"",__LINE__);
  for(unsigned i=0;i<sceneCount;++i){ChannelMask mask;checked(decodeMask(parsed["scenes"][i]["maskHex"].as<std::string>(),mask)&&mask==lib->scenes[i].mask,__LINE__);checked(parsed["scenes"][i]["channels"]==1,__LINE__);}
  for(unsigned i=0;i<showCount;++i){checked(parsed["shows"][i]["steps"].size()==stepCount,__LINE__);checked(parsed["shows"][i]["steps"][stepCount-1]["hold"]==1000,__LINE__);}
  for(unsigned i=0;i<sequenceCount;++i){checked(parsed["sequences"][i]["steps"].size()==cueCount,__LINE__);checked(parsed["sequences"][i]["steps"][0]["actions"].size()==cueActionCount,__LINE__);checked(parsed["sequences"][i]["duration"]==cueCount*60,__LINE__);}
  for(unsigned i=0;i<movementCount;++i){checked(parsed["movements"][i]["offsets"].size()==movementChannels,__LINE__);checked(parsed["movements"][i]["limits"].size()==movementChannels,__LINE__);}
  checked(catalogJson(*lib,32).empty(),__LINE__); // Never return partial JSON on allocation pressure.
}
