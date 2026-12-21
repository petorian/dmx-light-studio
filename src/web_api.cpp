#include "web_api.h"
#include "control.h"
#include "config.h"
#include "network.h"
#include "dmx.h"
#include "artnet.h"
#include "studio.h"
#include "scheduler.h"
#include "realtime.h"
#include <WiFi.h>

namespace {
std::string array(const dmx::Frame& frame) {
  std::string out="["; out.reserve(2050);
  for (size_t i=1;i<=512;++i) { if (i>1) out+=','; out+=std::to_string(frame[i]); }
  return out+"]";
}
bool value(const portal::Form& form,const char* key,uint32_t max,uint32_t& result) {
  return form.get(key) && settings::number(form.get(key),max,result);
}
}
namespace webapi {
std::string quoted(const std::string& value) {
  std::string out="\"";
  for (unsigned char c:value) {
    if (c=='"' || c=='\\') { out+='\\'; out+=char(c); }
    else if (c<32) { char text[7]; std::snprintf(text,sizeof(text),"\\u%04x",c); out+=text; }
    else out+=char(c);
  }
  return out+'"';
}
std::string state(bool compact) {
  const auto& engine=control::engine();
  const auto final=control::output();const auto render=realtime::stats();
  const auto net=artnet::stats(); const auto driver=dmx::stats();
  static uint32_t previousMs=0, previousFrames=0;
  static float rate=0;
  const uint32_t now=millis();
  if (uint32_t(now-previousMs)>=1000) {
    rate=(driver.frames-previousFrames)*1000.0f/uint32_t(now-previousMs);
    previousMs=now; previousFrames=driver.frames;
  }
  char hz[24]; std::snprintf(hz,sizeof(hz),"%.2f",rate);
  std::string out="{\"version\":"+quoted(config::version)+",\"hostname\":"+quoted(network::config().hostname)+
    ",\"ip\":"+quoted(network::address().c_str())+",\"wifi\":"+(network::connected()?"true":"false")+
    ",\"network\":{\"mode\":"+quoted(network::mode())+",\"ssid\":"+quoted(network::portalActive()?network::hotspotName():network::config().ssid)+
    ",\"dhcpServer\":"+(network::hotspotDhcp()?"true":"false")+",\"clients\":"+std::to_string(network::hotspotClients())+
    ",\"channel\":"+std::to_string(network::portalActive()?1:WiFi.channel())+",\"canTryClient\":"+(network::canTryClient()?"true":"false")+",\"switchPending\":"+(network::switchPending()?"true":"false")+"}"+
    ",\"rssi\":"+std::to_string(network::connected()?WiFi.RSSI():0)+",\"uptime\":"+std::to_string(now/1000)+
    ",\"heapMin\":"+std::to_string(ESP.getMinFreeHeap())+",\"heapLargest\":"+std::to_string(ESP.getMaxAllocHeap())+",\"heap\":"+std::to_string(ESP.getFreeHeap())+",\"universe\":"+std::to_string(network::config().universe)+
    ",\"hz\":"+hz+",\"dmxErrors\":"+std::to_string(driver.errors)+",\"failed\":"+(driver.failed?"true":"false")+
    ",\"dmxMaxGapUs\":"+std::to_string(driver.maxGapUs)+",\"dmxLate\":"+std::to_string(driver.late)+
    ",\"mode\":"+quoted(control::modeName(engine.mode))+",\"blackout\":"+(engine.blackout?"true":"false")+
    ",\"master\":"+std::to_string(engine.master)+",\"address\":"+std::to_string(engine.address)+
    ",\"rgbAddress\":"+std::to_string(engine.address+engine.rgbOffset)+",\"fixtureWidth\":"+std::to_string(engine.fixtureWidth)+
    ",\"speed\":"+std::to_string(engine.stepMs)+",\"revision\":"+std::to_string(engine.revision)+
    ",\"artnetActive\":"+(net.active?"true":"false")+",\"packets\":"+std::to_string(net.accepted)+
    ",\"invalid\":"+std::to_string(net.invalid)+",\"conflicts\":"+std::to_string(net.conflicts)+",\"filtered\":"+std::to_string(net.filtered)+",\"artnetPolls\":"+std::to_string(net.polls)+
    ",\"render\":{\"ticks\":"+std::to_string(render.ticks)+",\"changes\":"+std::to_string(render.changes)+",\"maxGapUs\":"+std::to_string(render.maxGapUs)+",\"maxWorkUs\":"+std::to_string(render.maxWorkUs)+",\"late\":"+std::to_string(render.late)+"}"+
    ",\"layoutDirty\":"+(control::layoutDirty()?"true":"false")+(compact&&engine.manual==final?",\"webEqualsOutput\":true":",\"web\":"+array(engine.manual))+
    ",\"output\":"+array(final)+",\"studio\":"+studio::status()+",\"schedule\":"+scheduler::status()+"}";
  return out;
}
std::string layout() {
  const auto& layout=control::layout();
  std::string out="{\"names\":[";
  for (size_t i=0;i<512;++i) { if (i) out+=','; out+=quoted(layout.names[i]); }
  out+="],\"groups\":[";
  for (size_t i=0;i<8;++i) {
    if (i) out+=',';
    const auto& group=layout.groups[i];
    out+="{\"name\":"+quoted(group.name)+",\"first\":"+std::to_string(group.first)+",\"last\":"+std::to_string(group.last)+"}";
  }
  return out+"]}";
}
int command(const portal::Form& form,std::string& message) {
  auto& engine=control::engine();
  const char* action=form.get("action");
  message="Invalid command or value";
  if (!action) return 400;
  const std::string a=action;
  uint32_t n=0,v=0;
  bool ok=false;
  if(a=="wifiScan")return network::requestScan(message);
  if(a=="networkMode") {
    const char* mode=form.get("mode");if(!mode||!value(form,"confirm",1,v)||v!=1||(std::strcmp(mode,"hotspot")&&std::strcmp(mode,"client")))return 400;
    if(!network::requestMode(std::strcmp(mode,"hotspot")==0)){message="Network switch unavailable: configure Wi-Fi first, or wait for the pending switch";return 409;}
    message="Network switch queued. Reconnect to the selected network.";return 200;
  }
  if (a=="mode") {
    const char* mode=form.get("mode"); if (!mode) return 400;
    if (std::strcmp(mode,"manual")!=0 && std::strcmp(mode,"artnet")!=0 && std::strcmp(mode,"auto")!=0) return 400;
    if(std::strcmp(mode,"auto")==0 && !engine.fixtureWidth) { message="Add an Ayra RGBW fixture before using the RGBW cycle"; return 409; }
    if (!scheduler::release()) { message="Could not disarm the timed show; check storage"; return 503; }
    if (std::strcmp(mode,"manual")==0) { studio::cancel(); engine.setMode(control::Mode::Manual,millis()); }
    else if (std::strcmp(mode,"artnet")==0) { studio::cancel(); engine.setMode(control::Mode::ArtNet,millis()); }
    else if (std::strcmp(mode,"auto")==0) { studio::cancel(); engine.setMode(control::Mode::Automatic,millis()); }
    else return 400;
    ok=true;
  } else if (a=="blackout") {
    if (!value(form,"value",1,v)) return 400;
    engine.setBlackout(v!=0); ok=true;
  } else if (a=="channel") {
    if (!value(form,"channel",512,n) || !value(form,"value",255,v) || n<1) return 400;
    if(studio::triggerReserved(n)){message="Use a Trigger pad in Live";return 409;}
    ok=engine.setChannel(n,v);
  } else if (a=="fixtureColor") {
    uint32_t index=0,group=0,expected=0,components=0,r=0,g=0,b=0,w=0;
    if(!value(form,"index",7,index)||!value(form,"group",32,group)||!value(form,"revision",0xffffffffu,expected)||!value(form,"components",15,components)||!components||!value(form,"r",255,r)||!value(form,"g",255,g)||!value(form,"b",255,b)||!value(form,"w",255,w))return 400;
    ok=studio::color(index,group,expected,{{uint8_t(r),uint8_t(g),uint8_t(b),uint8_t(w)}},components);
    if(!ok){message="Select Manual and refresh the fixture/color group before changing colors";return 409;}
  } else if (a=="rgbw") {
    uint32_t r=0,g=0,b=0,w=0;
    if (!value(form,"r",255,r) || !value(form,"g",255,g) || !value(form,"b",255,b) || !value(form,"w",255,w)) return 400;
    ok=engine.rgbw(r,g,b,w);
  } else if (a=="master") {
    if (!value(form,"value",255,v)) return 400;
    ok=engine.setMaster(v);
  } else if (a=="address") {
    if (!value(form,"value",509,v) || v<1) return 400;
    ok=studio::address(v);
    if (!ok) { message="Address overlaps or scenes exist. Edit the patch under Fixtures & Scenes"; return 409; }
  } else if (a=="speed") {
    if (!value(form,"value",10000,v) || v<250) return 400;
    ok=engine.setSpeed(v);
  } else if (a=="clear") ok=engine.clear();
  else if (a=="name") {
    if (!value(form,"channel",512,n) || n<1 || !form.get("name")) return 400;
    ok=control::setName(n,form.get("name"));
    if (!ok) return 400;
  } else if (a=="group") {
    uint32_t first=0,last=0;
    if (!value(form,"index",7,n) || !value(form,"first",512,first) || !value(form,"last",512,last) || !form.get("name")) return 400;
    ok=control::setGroup(n,form.get("name"),first,last);
    if (!ok) return 400;
  } else if (a=="saveLayout") {
    ok=control::saveLayout();
    if (!ok) { message="Save failed; wait 10 seconds and try again"; return 503; }
  } else return 400;
  if (!ok) { message="Select Manual before changing these values"; return 409; }
  message="OK"; control::update(millis(),true); return 200;
}
}
