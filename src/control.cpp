#include "control.h"
#include "dmx.h"
#include "studio.h"
#include "realtime.h"
#include <LittleFS.h>
#include <Arduino.h>

namespace {
control::Engine controller;
control::Layout labels;
dmx::Frame sent{};
bool dirty = false;
bool filesystem = false;
uint32_t savedAt = 0;
constexpr uint32_t magic = 0x57454201;
uint32_t checksum(const control::Layout& value) {
  const auto* bytes = reinterpret_cast<const uint8_t*>(&value);
  uint32_t hash = 2166136261u;
  for (size_t i=0;i<sizeof(value);++i) hash=(hash^bytes[i])*16777619u;
  return hash;
}
}
namespace control {
bool restoreLayout(const Layout& value) {
  if (!validLayout(value)) return false;
  auto file=LittleFS.open("/layout.tmp","w");
  const uint32_t header[]={magic,checksum(value)};
  bool ok=file && file.write(reinterpret_cast<const uint8_t*>(header),sizeof(header))==sizeof(header) && file.write(reinterpret_cast<const uint8_t*>(&value),sizeof(value))==sizeof(value);
  file.flush(); file.close(); return ok && LittleFS.rename("/layout.tmp","/layout.bin");
}
void begin() {
  controller=Engine{}; sent.fill(0);
  filesystem=LittleFS.begin(true);
  if (filesystem) {
    auto file=LittleFS.open("/layout.bin","r");
    uint32_t header[2]{};
    if (file && file.size()==sizeof(header)+sizeof(labels) && file.read(reinterpret_cast<uint8_t*>(header),sizeof(header))==sizeof(header)) {
      const auto count=file.read(reinterpret_cast<uint8_t*>(&labels),sizeof(labels));
      if (count!=sizeof(labels) || header[0]!=magic || !validLayout(labels) || checksum(labels)!=header[1]) {
        std::memset(labels.names,0,sizeof(labels.names));
        for (auto& group:labels.groups) group=Group{};
      }
    }
    file.close();
  } else Serial.println("ERROR: layout filesystem unavailable; controls still work in RAM");
  dmx::publish(sent);
}
Engine& engine() { return controller; }
const Layout& layout() { return labels; }
bool layoutDirty() { return dirty; }
const dmx::Frame& output() { if(realtime::stats().ready)realtime::output(sent);return sent; }
void update(uint32_t now,bool force) {
  static uint32_t last=0,previousRevision=0;
  if(!force&&uint32_t(now-last)<render::periodMs&&previousRevision==controller.revision)return;
  last=now;studio::update(now);previousRevision=controller.revision;
  static render::Plan draft;studio::prepare(draft);
  if(realtime::stats().ready){realtime::submit(draft);realtime::output(sent);}
  else {auto next=controller.output(now);render::applyEffects(draft,next,now);if(next!=sent&&dmx::publish(next))sent=next;}
}

bool setName(unsigned channel, const char* name) {
  if (channel<1 || channel>512 || !validLabel(name)) return false;
  std::strcpy(labels.names[channel-1],name); dirty=true; return true;
}
bool setGroup(unsigned index, const char* name, unsigned first, unsigned last) {
  if (index>7 || !validLabel(name) || first<1 || last>512 || first>last) return false;
  auto& group=labels.groups[index]; std::strcpy(group.name,name);
  group.first=uint16_t(first); group.last=uint16_t(last); dirty=true; return true;
}
bool saveLayout() {
  if (!dirty) return true;
  const uint32_t now=millis();
  if (savedAt && uint32_t(now-savedAt)<10000) return false;
  if (!filesystem) return false;
  auto file=LittleFS.open("/layout.tmp","w");
  const uint32_t header[]={magic,checksum(labels)};
  bool ok=file && file.write(reinterpret_cast<const uint8_t*>(header),sizeof(header))==sizeof(header) &&
    file.write(reinterpret_cast<const uint8_t*>(&labels),sizeof(labels))==sizeof(labels);
  file.flush(); file.close();
  if (ok) ok=LittleFS.rename("/layout.tmp","/layout.bin");
  if (ok) { dirty=false; savedAt=now; }
  return ok;
}
}
