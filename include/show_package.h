#pragma once
#include "studio_library_json.h"
#include "settings.h"
namespace studio {
// Small, sparse, append-only show packages. No profiles/network/account fields.
inline bool showPackage(JsonVariantConst r,const Library& current,Library& out,std::string& error) {
  error="Invalid show file";
  if(!r.is<JsonObjectConst>() || !r["format"].is<const char*>() || std::strcmp(r["format"],"dmx-light-show") || !r["schema"].is<unsigned>() || r["schema"].as<unsigned>()!=1)return false;
  char title[25]{};if(!label(r["name"],title))return false;
  if(!r["patch"].is<const char*>() || r["patch"].as<std::string>()!=patchKey(current)){error="The show uses a different fixture patch/profile. Use a show made for this controller's fixtures.";return false;}
  if(!r["scenes"].is<JsonArrayConst>() || !r["chases"].is<JsonArrayConst>() || !r["pads"].is<JsonArrayConst>())return false;
  auto scenes=r["scenes"].as<JsonArrayConst>(),chases=r["chases"].as<JsonArrayConst>(),pads=r["pads"].as<JsonArrayConst>();
  if(!scenes.size() || scenes.size()>sceneCount || chases.size()>showCount || pads.size()>padCount)return false;
  unsigned freeScenes[sceneCount]{},freeShows[showCount]{},freePads[padCount]{},ns=0,nh=0,np=0;
  for(unsigned i=0;i<sceneCount;++i)if(!current.scenes[i].used)freeScenes[ns++]=i;
  for(unsigned i=0;i<showCount;++i)if(!current.shows[i].used)freeShows[nh++]=i;
  for(unsigned i=0;i<padCount;++i)if(current.pads[i].kind==PadKind::Empty)freePads[np++]=i;
  if(ns<scenes.size()||nh<chases.size()||np<pads.size()){error="Not enough empty slots. This show needs "+std::to_string(scenes.size())+" scenes, "+std::to_string(chases.size())+" chases and "+std::to_string(pads.size())+" pads. Existing items are never overwritten.";return false;}
  out=current;std::array<std::string,sceneCount> sceneIds{};std::array<std::string,showCount> showIds{};
  auto id=[](JsonVariantConst value,std::string& target){char text[25]{};if(!label(value,text))return false;target=text;return true;};
  auto find=[](const std::string* ids,size_t count,const std::string& key)->int{for(size_t i=0;i<count;++i)if(ids[i]==key)return int(i);return -1;};
  unsigned i=0;
  for(auto item:scenes){
    auto& scene=out.scenes[freeScenes[i]];
    if(!id(item["id"],sceneIds[i])||find(sceneIds.data(),i,sceneIds[i])>=0||!label(item["name"],scene.name)||!item["channels"].is<JsonObjectConst>())return false;
    scene.values.fill(0);scene.mask.reset();scene.used=true;
    for(JsonPairConst pair:item["channels"].as<JsonObjectConst>()){
      uint32_t channel=0;unsigned value=0;const char* key=pair.key().c_str();
      if(!settings::number(key,512,channel)||!channel||std::to_string(channel)!=key||!integer(pair.value(),255,value))return false;
      scene.mask[channel]=true;scene.values[channel]=uint8_t(value);
    }
    if(scene.mask.none()||!sceneValid(out,scene)){error="A scene has empty, unpatched or unreviewed channels.";return false;}++i;
  }
  i=0;
  for(auto item:chases){
    auto& chase=out.shows[freeShows[i]];unsigned n=0;
    if(!id(item["id"],showIds[i])||find(showIds.data(),i,showIds[i])>=0||!label(item["name"],chase.name)||!integer(item["loops"],999,n)||!item["steps"].is<JsonArrayConst>())return false;
    chase.loops=uint16_t(n);chase.count=0;chase.used=true;auto steps=item["steps"].as<JsonArrayConst>();if(!steps.size()||steps.size()>stepCount)return false;
    for(auto step:steps){
      if(!step["scene"].is<const char*>())return false;
      const int ref=find(sceneIds.data(),scenes.size(),step["scene"].as<std::string>());if(ref<0)return false;
      auto& target=chase.steps[chase.count++];target.scene=uint8_t(freeScenes[ref]);
      if(!integer(step["fade"],600000,n))return false;target.fade=n;
      if(!integer(step["hold"],600000,n)||n<50)return false;target.hold=n;
    }
    if(!showValid(out,chase)){error="Every step of a chase must include the same channels.";return false;}++i;
  }
  i=0;
  for(auto item:pads){
    auto& pad=out.pads[freePads[i++]];unsigned color=0;
    if(!label(item["name"],pad.name)||!integer(item["color"],padColorCount-1,color)||!item["kind"].is<const char*>()||!item["target"].is<const char*>())return false;
    const std::string kind=item["kind"].as<std::string>(),target=item["target"].as<std::string>();int ref=-1;
    if(kind=="scene"){ref=find(sceneIds.data(),scenes.size(),target);if(ref>=0){pad.kind=PadKind::Scene;pad.target=uint8_t(freeScenes[ref]);}}
    else if(kind=="chase"){ref=find(showIds.data(),chases.size(),target);if(ref>=0){pad.kind=PadKind::Chase;pad.target=uint8_t(freeShows[ref]);}}
    if(ref<0)return false;pad.color=uint8_t(color);
  }
  if(!valid(out))return false;
  error=std::string(title)+": "+std::to_string(scenes.size())+" scenes, "+std::to_string(chases.size())+" chases, "+std::to_string(pads.size())+" pads. Added to empty slots; existing items stay unchanged.";return true;
}
}
