#pragma once
#include <cstdint>
#include <cstddef>
#include <cstring>
#include <cstdio>

namespace settings {
constexpr size_t setupSecretLength = 10;
constexpr char setupAlphabet[] = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
inline bool validSetupPassword(const char* value,size_t length) {
  if (!value || length<8 || length>63) return false;
  bool visible=false;
  for (size_t i=0;i<length;++i) {
    const auto c=static_cast<uint8_t>(value[i]);
    if (c<32 || c>126) return false;
    visible|=c!=32;
  }
  return visible;
}
static_assert(sizeof(setupAlphabet) - 1 == 32, "Setup alphabet must have 32 symbols");
inline bool validSetupSecret(const char* value, size_t length) {
  if (!value || length != setupSecretLength) return false;
  for (size_t i = 0; i < length; ++i)
    if (!value[i] || !std::strchr(setupAlphabet, value[i])) return false;
  return true;
}
inline bool makeSetupSecret(const uint8_t* random, size_t length, char* out, size_t capacity) {
  if (!random || !out || length < setupSecretLength || capacity <= setupSecretLength) return false;
  for (size_t i = 0; i < setupSecretLength; ++i) out[i] = setupAlphabet[random[i] & 31];
  out[setupSecretLength] = 0;
  return true;
}
enum class Loss : uint8_t { Blackout = 0, Hold = 1 };
struct LegacyConfig {
  char ssid[33]{};
  char password[65]{};
  char hostname[33] = "dmx-controller";
  uint16_t universe = 0;
  uint16_t timeoutMs = 2500;
  Loss loss = Loss::Blackout;
  uint8_t staticIp = 0;
  uint8_t ip[4]{}, gateway[4]{}, mask[4]{}, dns[4]{};
};
struct Config : LegacyConfig { uint8_t allowedSource[4]{}; };
inline bool terminated(const char* s, size_t n) { return std::memchr(s, 0, n) != nullptr; }
inline uint32_t ipNumber(const uint8_t* p) {
  return (uint32_t(p[0]) << 24) | (uint32_t(p[1]) << 16) | (uint32_t(p[2]) << 8) | p[3];
}
inline bool parseIp(const char* text, uint8_t* out) {
  uint8_t value[4]{};
  for (int i = 0; i < 4; ++i) {
    if (*text < '0' || *text > '9') return false;
    unsigned n = 0, digits = 0;
    while (*text >= '0' && *text <= '9') {
      n = n * 10 + unsigned(*text++ - '0');
      if (++digits > 3 || n > 255) return false;
    }
    value[i] = uint8_t(n);
    if (i < 3 && *text++ != '.') return false;
  }
  if (*text) return false;
  std::memcpy(out, value, 4);
  return true;
}
inline bool number(const char* s, uint32_t max, uint32_t& result) {
  if (!s || !*s) return false;
  uint32_t n = 0;
  for (; *s; ++s) {
    if (*s < '0' || *s > '9') return false;
    const unsigned d = unsigned(*s - '0');
    if (d > max || n > (max - d) / 10) return false;
    n = n * 10 + d;
  }
  result = n;
  return true;
}
inline bool hostValid(const char* s) {
  const size_t n = std::strlen(s);
  if (n < 1 || n > 32 || s[0] == '-' || s[n-1] == '-') return false;
  for (size_t i = 0; i < n; ++i)
    if (!((s[i] >= 'a' && s[i] <= 'z') || (s[i] >= '0' && s[i] <= '9') || s[i] == '-')) return false;
  return true;
}
inline bool unicast(const uint8_t* ip) {
  return ip[0] != 0 && ip[0] != 127 && ip[0] < 224 && ipNumber(ip) != 0xffffffff;
}
inline bool sourceAllowed(const Config& c,const uint8_t* sender) {
  return ipNumber(c.allowedSource)==0 || std::memcmp(c.allowedSource,sender,4)==0;
}
inline bool valid(const Config& c) {
  if (!terminated(c.ssid, sizeof(c.ssid)) || !terminated(c.password, sizeof(c.password)) ||
      !terminated(c.hostname, sizeof(c.hostname)) || !hostValid(c.hostname)) return false;
  const size_t p = std::strlen(c.password);
  // WPA2 passphrase only: open WLANs and raw 64-digit PSKs are deliberately excluded.
  if (c.ssid[0] && (p < 8 || p > 63)) return false;
  if (c.universe > 32767 || c.timeoutMs < 1000 || c.timeoutMs > 30000 ||
      uint8_t(c.loss) > 1 || c.staticIp > 1 || (ipNumber(c.allowedSource)!=0 && !unicast(c.allowedSource))) return false;
  if (!c.staticIp) return true;
  const uint32_t mask = ipNumber(c.mask), inv = ~mask, ip = ipNumber(c.ip);
  if (mask == 0 || inv < 3 || (inv & (inv + 1)) != 0 ||
      !unicast(c.ip) || !unicast(c.gateway) || !unicast(c.dns)) return false;
  if ((ip & inv) == 0 || (ip & inv) == inv) return false;
  const uint32_t gw = ipNumber(c.gateway);
  if ((gw & mask) != (ip & mask) || (gw & inv) == 0 || (gw & inv) == inv || gw == ip) return false;
  // Configuration AP reserves 192.168.4.0/24; reject overlapping static networks.
  if ((ip & mask) == (0xc0a80401u & mask)) return false;
  return true;
}
bool load(Config& out);
bool save(const Config& config);
bool setupSecret(char* out, size_t capacity);
bool saveSetupSecret(const char* password,size_t length);
}
