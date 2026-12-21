#pragma once
#include "studio_library_json.h"
#include "scheduler_model.h"
#include "settings.h"
#include <memory>
namespace backup {
constexpr size_t maxBytes=98304, jsonCapacity=98304;
struct Snapshot { settings::Config network; control::Layout layout; studio::Library library; schedule::Plan plan; };
inline bool text(JsonVariantConst v,char* out,size_t capacity) {
  if (!v.is<const char*>()) return false;
  const auto s=v.as<JsonString>();
  if (s.size()>=capacity || s.size()!=std::strlen(s.c_str())) return false;
  std::memcpy(out,s.c_str(),s.size()+1); return true;
}
inline void writeParts(JsonObject r,const settings::Config& network,const control::Layout& layout,const studio::Library& library,const schedule::Plan& plan,bool includeLibrary=true) {
  r["format"]="dmx-light-studio"; r["schema"]=11;
  auto n=r.createNestedObject("network"); n["ssid"]=network.ssid; n["password"]=network.password; n["hostname"]=network.hostname;
  n["universe"]=network.universe; n["timeoutMs"]=network.timeoutMs; n["loss"]=unsigned(network.loss); n["staticIp"]=network.staticIp;
  const uint8_t* ips[]={network.ip,network.gateway,network.mask,network.dns}; const char* keys[]={"ip","gateway","mask","dns"};
  for (unsigned i=0;i<4;++i) { auto a=n.createNestedArray(keys[i]); for(unsigned j=0;j<4;++j) a.add(ips[i][j]); }
  auto allowed=n.createNestedArray("allowedSource"); for(auto byte:network.allowedSource) allowed.add(byte);
  auto names=r.createNestedArray("channelNames"); for (const auto& name:layout.names) names.add(name);
  auto groups=r.createNestedArray("groups"); for(const auto& g:layout.groups) { auto o=groups.createNestedObject(); o["name"]=g.name; o["first"]=g.first; o["last"]=g.last; }
  if(includeLibrary)studio::writeLibrary(r,library);
  auto p=r.createNestedObject("schedule"); p["target"]=plan.target; p["consumedThrough"]=plan.consumedThrough; p["duration"]=plan.duration; p["show"]=plan.show;
  // Armed state, live values, sessions and passwords for controller access are never restored.
}
inline void write(JsonObject r,const Snapshot& s){writeParts(r,s.network,s.layout,s.library,s.plan);}
inline bool read(JsonObjectConst r,Snapshot& s,bool includeLibrary=true) {
  unsigned v=0;
  if (!r["format"].is<const char*>() || std::strcmp(r["format"],"dmx-light-studio") || !studio::integer(r["schema"],11,v) || v<1) return false;
  const unsigned schema=v;
  auto n=r["network"];
  if(!text(n["ssid"],s.network.ssid,33) || !text(n["password"],s.network.password,65) || !text(n["hostname"],s.network.hostname,33)) return false;
  if(!studio::integer(n["universe"],32767,v)) return false;
  s.network.universe=uint16_t(v);
  if(!studio::integer(n["timeoutMs"],30000,v)) return false;
  s.network.timeoutMs=uint16_t(v);
  if(!studio::integer(n["loss"],1,v)) return false;
  s.network.loss=settings::Loss(v);
  if(!studio::integer(n["staticIp"],1,v)) return false;
  s.network.staticIp=uint8_t(v);
  uint8_t* ips[]={s.network.ip,s.network.gateway,s.network.mask,s.network.dns}; const char* keys[]={"ip","gateway","mask","dns"};
  for(unsigned i=0;i<4;++i) { auto a=n[keys[i]].as<JsonArrayConst>(); if(a.size()!=4) return false; for(unsigned j=0;j<4;++j) { if(!studio::integer(a[j],255,v)) return false; ips[i][j]=uint8_t(v); } }
  std::memset(s.network.allowedSource,0,4);
  if(schema>=3) { auto source=n["allowedSource"].as<JsonArrayConst>(); if(source.size()!=4) return false;for(unsigned i=0;i<4;++i) {if(!studio::integer(source[i],255,v))return false;s.network.allowedSource[i]=uint8_t(v);} }
  if(!settings::valid(s.network)) return false;
  auto names=r["channelNames"].as<JsonArrayConst>(); auto groups=r["groups"].as<JsonArrayConst>();
  if(names.size()!=512 || groups.size()!=8) return false;
  for(unsigned i=0;i<512;++i) if(!text(names[i],s.layout.names[i],25)) return false;
  for(unsigned i=0;i<8;++i) { auto& g=s.layout.groups[i]; if(!text(groups[i]["name"],g.name,25) || !studio::integer(groups[i]["first"],512,v)) return false; g.first=uint16_t(v); if(!studio::integer(groups[i]["last"],512,v)) return false; g.last=uint16_t(v); }
  if(!control::validLayout(s.layout)) return false;
  if(includeLibrary && schema>=8&&!r["sequences"].is<JsonArrayConst>())return false;
  if(includeLibrary && !studio::readLibrary(r,s.library,schema==1,schema>=3,schema>=4,schema>=5,schema>=6)) return false;
  auto p=r["schedule"]; if(!p["target"].is<int64_t>() || !p["consumedThrough"].is<int64_t>()) return false;
  s.plan.target=p["target"].as<int64_t>(); s.plan.consumedThrough=p["consumedThrough"].as<int64_t>(); s.plan.armed=false;
  if(!studio::integer(p["duration"],57600,v) || v<1) return false;
  s.plan.duration=v;
  if(!studio::integer(p["show"],studio::showCount+studio::sequenceCount-1,v)) return false;
  s.plan.show=uint8_t(v);if(s.plan.show<studio::showCount&&s.plan.duration>3600)return false;
  return (s.plan.target==0 || (s.plan.target>=schedule::earliest && s.plan.target<schedule::latest)) && s.plan.consumedThrough>=0 && s.plan.consumedThrough<schedule::latest &&
    (!includeLibrary || !s.plan.target || (s.plan.show<studio::showCount?s.library.shows[s.plan.show].used:s.library.sequences[s.plan.show-studio::showCount].used));
}
// Replayed before normal startup after an interrupted restore. Nothing starts until all writes succeed.
template<class Store> bool apply(Store& store,const Snapshot& s) {
  return store.layout(s.layout) && store.library(s.library) && store.schedule(s.plan) && store.network(s.network) && store.finish();
}
}
