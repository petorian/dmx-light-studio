#pragma once
#include "controller.h"
#define ARDUINOJSON_ENABLE_STD_STRING 1
#include <ArduinoJson.h>
#include <string>
#include <array>
namespace fixtures {
constexpr unsigned customCount=5, maxChannels=32, maxProfileBytes=3500, catalogBytes=9216;
constexpr unsigned firstCustom=3, lastCustom=firstCustom+customCount-1;
enum class Function : uint8_t { Generic, Dimmer, Red, Green, Blue, White, Strobe, Pan, Tilt, Fog, Control, Position, ColorWheel, Trigger };
constexpr const char* functions[]={"generic","dimmer","red","green","blue","white","strobe","pan","tilt","fog","control","position","colorwheel","trigger"};
struct Channel { Function function=Function::Generic; uint8_t initial=0,group=0,minimum=0,maximum=255,fine=0; bool fade=false,position=false; int16_t blackout=-2; }; // -2 automatic, -1 keep, 0..255 forced value
struct Profile { std::string definition; std::array<Channel,maxChannels> channels{}; uint8_t count=0; bool reviewed=false; };
using Catalog=std::array<Profile,customCount>;
inline bool integer(JsonVariantConst v,unsigned max,unsigned& out) { if(!v.is<unsigned>() || v.as<unsigned>()>max) return false; out=v.as<unsigned>(); return true; }
inline bool text(JsonVariantConst v,size_t max,bool empty=false) {
  return v.is<const char*>() && v.as<JsonString>().size()==std::strlen(v.as<const char*>()) &&
    (empty || (v.as<JsonString>().size()>0 && std::string(v.as<const char*>()).find_first_not_of(' ')!=std::string::npos)) && control::validLabel(v.as<const char*>(),max);
}
inline bool intensity(Function f) { return f>=Function::Dimmer && f<=Function::White; }
inline bool read(JsonVariantConst item,Profile& out) {
  if(!item.is<JsonObjectConst>() || !text(item["manufacturer"],48) || !text(item["model"],48) || !text(item["mode"],48) || !item["reviewed"].is<bool>()) return false;
  auto channels=item["channels"].as<JsonArrayConst>(); if(channels.size()<1 || channels.size()>maxChannels) return false;
  Profile next; next.count=uint8_t(channels.size()); next.reviewed=item["reviewed"].as<bool>(); unsigned value=0,index=0;
  std::array<std::string,maxChannels> groups{};unsigned groupCount=0;std::array<unsigned,4> occurrence{};
  for(auto c:channels) {
    if(!text(c["name"],48) || !c["function"].is<const char*>() || !integer(c["default"],255,value) || !c["fade"].is<bool>()) return false;
    auto& core=next.channels[index++]; core.initial=uint8_t(value); core.fade=c["fade"].as<bool>();
    bool found=false; for(unsigned f=0;f<sizeof(functions)/sizeof(*functions);++f) if(std::strcmp(c["function"],functions[f])==0) { core.function=Function(f);found=true;break; }
    if(!found || (core.fade && !intensity(core.function))) return false;
    core.position=core.function==Function::Pan||core.function==Function::Tilt||core.function==Function::Position;
    if(c.containsKey("blackout")) {
      unsigned off=0;
      if(c["blackout"].is<const char*>()&&std::strcmp(c["blackout"],"keep")==0)core.blackout=-1;
      else if(integer(c["blackout"],255,off))core.blackout=int16_t(off);
      else return false;
    }
    if(core.function==Function::Trigger&&(core.initial||core.blackout>0||core.blackout==-1))return false;
    // Compatibility for pre-capability profiles only; new profiles use Position.
    const char* name=c["name"];
    if(!c.containsKey("position") && (core.function==Function::Generic||core.function==Function::Control) && std::strlen(name)==15 && std::strncmp(name,"Beam ",5)==0 && name[5]>='1'&&name[5]<='6' && std::strcmp(name+6," rotation")==0)core.position=true;
    if(c.containsKey("position")) {
      auto p=c["position"];unsigned low=0,high=0,fine=0;
      if(!p.is<JsonObjectConst>() || !(core.position||core.function==Function::Generic||core.function==Function::Control) || !integer(p["min"],255,low)||!integer(p["max"],255,high)||low>=high)return false;
      if(p.containsKey("fine")&&(!integer(p["fine"],channels.size(),fine)||!fine||fine==index))return false;
      core.position=true;core.minimum=uint8_t(low);core.maximum=uint8_t(high);core.fine=uint8_t(fine);
    }
    if(c.containsKey("group") && !text(c["group"],24))return false;
    if(core.function>=Function::Red&&core.function<=Function::White) {
      std::string group=c.containsKey("group")?std::string("named:")+c["group"].as<const char*>():"auto:"+std::to_string(++occurrence[unsigned(core.function)-unsigned(Function::Red)]);
      unsigned id=0;for(;id<groupCount&&groups[id]!=group;++id){}
      if(id==groupCount)groups[groupCount++]=group;
      core.group=uint8_t(id+1);
      for(unsigned j=0;j+1<index;++j)if(next.channels[j].group==core.group&&next.channels[j].function==core.function)return false;
    }
    if(c.containsKey("ranges")) {
      auto ranges=c["ranges"].as<JsonArrayConst>(); if(!c["ranges"].is<JsonArrayConst>() || ranges.size()>32) return false;
      unsigned after=0;
      for(auto range:ranges) { unsigned low=0,high=0; if(!integer(range["min"],255,low) || !integer(range["max"],255,high) || low>high || low<after || !text(range["name"],64)) return false; after=high+1; }
    }
  }
  std::array<bool,maxChannels> fineUsed{};
  for(unsigned i=0;i<next.count;++i)if(next.channels[i].fine) {
    const unsigned f=next.channels[i].fine-1;const auto& target=next.channels[f];
    if(fineUsed[f]||target.position||target.fade||target.group||(target.function!=Function::Generic&&target.function!=Function::Control))return false;
    fineUsed[f]=true;
  }
  for(unsigned i=0;i<next.count;++i)if((next.channels[i].position||fineUsed[i])&&next.channels[i].blackout>=0)return false;
  if(measureJson(item)>maxProfileBytes) return false;
  // Canonical data only: never let an imported "verified" flag or unknown
  // properties turn into capabilities claimed by the application.
  DynamicJsonDocument canonical(16000); auto root=canonical.to<JsonObject>();
  root["manufacturer"]=item["manufacturer"]; root["model"]=item["model"]; root["mode"]=item["mode"]; root["reviewed"]=next.reviewed;
  auto output=root.createNestedArray("channels");
  for(auto c:channels) { auto o=output.createNestedObject(); o["name"]=c["name"];o["function"]=c["function"];o["default"]=c["default"];o["fade"]=c["fade"];
    if(c.containsKey("blackout"))o["blackout"]=c["blackout"];
    if(c.containsKey("group"))o["group"]=c["group"];
    if(c.containsKey("position")){auto p=o.createNestedObject("position");p["min"]=c["position"]["min"];p["max"]=c["position"]["max"];if(c["position"].containsKey("fine"))p["fine"]=c["position"]["fine"];}
    auto ranges=c["ranges"].as<JsonArrayConst>(); if(ranges.size()) { auto a=o.createNestedArray("ranges");for(auto range:ranges) {auto r=a.createNestedObject();r["min"]=range["min"];r["max"]=range["max"];r["name"]=range["name"];} }
  }
  if(canonical.overflowed()) return false;
  serializeJson(canonical,next.definition); out=std::move(next); return true;
}
inline bool valid(const Catalog& catalog) {
  size_t total=0; for(const auto& p:catalog) { total+=p.definition.size(); if(p.definition.empty() && p.count) return false; }
  return total<=catalogBytes;
}
// Updating capabilities must not silently change a patched fixture's physical layout.
inline bool capabilityUpdate(const Profile& before,const Profile& after) {
  if(before.count!=after.count||!after.count||(before.reviewed&&!after.reviewed))return false;
  DynamicJsonDocument a(16000),b(16000);
  if(deserializeJson(a,before.definition)||deserializeJson(b,after.definition))return false;
  for(const char* key:{"manufacturer","model","mode"})if(a[key].as<std::string>()!=b[key].as<std::string>())return false;
  for(unsigned i=0;i<before.count;++i){
    auto old=a["channels"][i],next=b["channels"][i];
    if(old["name"].as<std::string>()!=next["name"].as<std::string>()||before.channels[i].initial!=after.channels[i].initial||before.channels[i].fade!=after.channels[i].fade)return false;
    const auto f=before.channels[i].function,g=after.channels[i].function;
    if(f!=g&&!((f==Function::Generic||f==Function::Control)&&(g==Function::Position||g==Function::ColorWheel)))return false;
    std::string x,y;serializeJson(old["ranges"],x);serializeJson(next["ranges"],y);if(x!=y)return false;
  }
  return true;
}
inline unsigned width(unsigned id,const Catalog& catalog) { return id==0?4:id==1?23:id==2?7:id>=3 && id<3+customCount?catalog[id-3].count:0; }
inline bool automated(unsigned id,const Catalog& catalog) { return id==0 || id==2 || (id>=3 && id<3+customCount && catalog[id-3].count && catalog[id-3].reviewed); }
inline Channel channel(unsigned id,unsigned offset,const Catalog& catalog) {
  if(id>=3 && id<3+customCount && offset<catalog[id-3].count) return catalog[id-3].channels[offset];
  Channel c;
  if(id==0 && offset<4) { c.function=Function(unsigned(Function::Red)+offset); c.fade=true;c.group=1; }
  if(id==2) { if(offset==0) { c.function=Function::Dimmer;c.initial=255;c.fade=true; } else if(offset>=2 && offset<=5) { c.function=Function(unsigned(Function::Red)+offset-2);c.fade=true;c.group=1; } else c.function=offset==1?Function::Strobe:Function::Control; }
  return c;
}
}
