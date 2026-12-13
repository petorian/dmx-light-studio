#include "settings.h"
#include <Preferences.h>
#include <esp_system.h>

namespace {
constexpr uint32_t magic = 0x444d5803;
struct Record { uint32_t magic; settings::Config config; uint32_t checksum; };
struct LegacyRecord { uint32_t magic; settings::LegacyConfig config; uint32_t checksum; };
static_assert(sizeof(Record)!=sizeof(LegacyRecord),"Network record versions must be distinguishable");
template<class T> uint32_t checksum(const T& c) {
  uint32_t hash = 2166136261u;
  const auto* p = reinterpret_cast<const uint8_t*>(&c);
  for (size_t i = 0; i < sizeof(c); ++i) hash = (hash ^ p[i]) * 16777619u;
  return hash;
}
}
namespace settings {
bool load(Config& out) {
  Preferences nvs;
  if (!nvs.begin("dmx-net", true)) return false;
  if(nvs.getBytesLength("config")==sizeof(LegacyRecord)) {
    LegacyRecord old{};
    const bool ok=nvs.getBytes("config",&old,sizeof(old))==sizeof(old) && old.magic==0x444d5802 && old.checksum==checksum(old.config);
    nvs.end(); if(!ok) return false;
    Config migrated{}; static_cast<LegacyConfig&>(migrated)=old.config;
    if(!valid(migrated)) return false;
    out=migrated; return true;
  }
  Record r{};
  const bool ok = nvs.getBytesLength("config") == sizeof(r) &&
                  nvs.getBytes("config", &r, sizeof(r)) == sizeof(r);
  nvs.end();
  if (!ok || r.magic != magic || r.checksum != checksum(r.config) || !valid(r.config)) return false;
  out = r.config;
  return true;
}
bool save(const Config& c) {
  if (!valid(c)) return false;
  Config previous{};
  if (load(previous) && std::memcmp(&previous, &c, sizeof(c)) == 0) return true;
  Preferences nvs;
  if (!nvs.begin("dmx-net", false)) return false;
  Record r{magic, c, 0};
  r.checksum = checksum(r.config);
  const bool ok = nvs.putBytes("config", &r, sizeof(r)) == sizeof(r);
  nvs.end();
  return ok;
}
bool setupSecret(char* out, size_t capacity) {
  if (capacity <= setupSecretLength) return false;
  Preferences nvs;
  if (!nvs.begin("dmx-net", false)) return false;
  if (nvs.isKey("setup-psk")) {
    const String chosen=nvs.getString("setup-psk", "");
    const bool ok=validSetupPassword(chosen.c_str(),chosen.length()) && capacity>chosen.length();
    if (ok) chosen.toCharArray(out,capacity);
    nvs.end(); return ok;
  }
  const String old = nvs.getString("setup-key", "");
  if (validSetupSecret(old.c_str(), old.length())) {
    old.toCharArray(out, capacity);
    nvs.end();
    return true;
  }
  uint8_t random[setupSecretLength];
  esp_fill_random(random, sizeof(random));
  makeSetupSecret(random, sizeof(random), out, capacity);
  const bool ok = nvs.putString("setup-key", out) == setupSecretLength;
  nvs.end();
  return ok;
}
bool saveSetupSecret(const char* password,size_t length) {
  if (!validSetupPassword(password,length)) return false;
  Preferences nvs; if (!nvs.begin("dmx-net",false)) return false;
  const bool ok=nvs.putString("setup-psk",password)==length;
  nvs.end(); return ok;
}
}
