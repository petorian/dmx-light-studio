#pragma once
#include "dmx_frame.h"
#include "settings.h"
#include <algorithm>
#include <cstring>

namespace artnet {
constexpr uint16_t port = 6454;
constexpr size_t maxPacket = 530;
constexpr uint8_t id[8] = {'A','r','t','-','N','e','t',0};
enum class Kind { Invalid, Ignored, Poll, Dmx };
struct Packet {
  Kind kind = Kind::Invalid;
  uint16_t universe = 0, length = 0;
  uint8_t sequence = 0, physical = 0;
  const uint8_t* data = nullptr;
};
inline uint16_t be16(const uint8_t* p) { return uint16_t(p[0]) * 256 + p[1]; }
inline Packet parse(const uint8_t* p, size_t size, uint16_t universe) {
  Packet r{};
  if (!p || size < 12 || size > maxPacket || std::memcmp(p, id, 8) || be16(p+10) < 14) return r;
  const uint16_t op = uint16_t(p[8]) | (uint16_t(p[9]) << 8);
  if (op == 0x2000) {
    if (size < 14) return r;
    if (p[12] & 0x20) { // Targeted ArtPoll: top and bottom are big endian.
      if (size < 18) return r;
      const auto top = be16(p+14), bottom = be16(p+16);
      if (top > 32767 || bottom > top) return r;
      if (universe < bottom || universe > top) { r.kind = Kind::Ignored; return r; }
    }
    r.kind = Kind::Poll;
    return r;
  }
  if (op != 0x5000) { r.kind = Kind::Ignored; return r; }
  if (size < 18 || (p[15] & 0x80)) return r;
  r.length = be16(p+16);
  if (r.length < 2 || r.length > 512 || (r.length & 1) || size < 18u + r.length) return r;
  r.universe = uint16_t(p[14]) | (uint16_t(p[15]) << 8);
  if (r.universe != universe) { r.kind = Kind::Ignored; return r; }
  r.sequence = p[12]; r.physical = p[13]; r.data = p+18; r.kind = Kind::Dmx;
  return r;
}

// First valid source owns this output until timeout; no implicit merging.
class Receiver {
 public:
  dmx::Frame frame{};
  uint32_t accepted = 0, conflicts = 0, outOfOrder = 0;
  bool active = false;
  uint32_t source = 0, lastMs = 0;
  uint8_t physical = 0, sequence = 0;
  bool ingest(const Packet& p, uint32_t sender, uint32_t now) {
    if (p.kind != Kind::Dmx || !p.data || p.length < 2 || p.length > 512) return false;
    if (active && (sender != source || p.physical != physical)) { ++conflicts; return false; }
    if (active && sequence && p.sequence) {
      const unsigned delta = (unsigned(p.sequence) + 255 - sequence) % 255;
      if (delta == 0 || delta > 127) { ++outOfOrder; return false; }
    }
    frame.fill(0); // Short packets clear their unused tail instead of retaining old effects.
    std::copy_n(p.data, p.length, frame.begin()+1);
    active = true; source = sender; physical = p.physical;
    sequence = p.sequence; lastMs = now; ++accepted;
    return true;
  }
  bool expire(uint32_t now, uint32_t timeout, settings::Loss loss) {
    if (!active || uint32_t(now - lastMs) < timeout) return false;
    lose(loss); return true;
  }
  void lose(settings::Loss loss) {
    active = false; source = 0; sequence = 0;
    if (loss == settings::Loss::Blackout) frame.fill(0);
  }
};

using Reply = std::array<uint8_t, 239>;
inline Reply pollReply(const uint8_t* ip, const uint8_t* mac, uint16_t universe,
                       bool dhcp, bool active, settings::Loss loss) {
  Reply r{};
  std::copy_n(id, 8, r.begin()); r[9] = 0x21;
  std::copy_n(ip, 4, r.begin()+10); r[14] = 0x36; r[15] = 0x19;
  r[17] = 2; r[18] = uint8_t(universe >> 8); r[19] = uint8_t((universe >> 4) & 15);
  // OEM 0xFFFF: unregistered/private prototype, never impersonate a vendor.
  r[20] = 0xff; r[21] = 0xff; r[23] = 0xe0;
  const char shortName[] = "ESP32 Smart DMX";
  const char longName[] = "ATOM S3 Lite - one DMX output - phase 2 prototype";
  std::copy_n(shortName, sizeof(shortName), r.begin()+26);
  std::copy_n(longName, sizeof(longName), r.begin()+44);
  const char report[] = "#0001 [0000] OK";
  std::copy_n(report, sizeof(report), r.begin()+108);
  r[173] = 1; r[174] = 0x80; r[182] = active ? 0x80 : 0;
  r[190] = uint8_t(universe & 15);
  // Standard offsets: MAC 201..206, BindIp 207..210, BindIndex 211, Status2 212.
  std::copy_n(mac, 6, r.begin()+201); std::copy_n(ip, 4, r.begin()+207);
  r[211] = 1; r[212] = uint8_t(0x0d | (dhcp ? 0x02 : 0));
  // GoodOutputB[4] starts at 213; Status3 at 217, RefreshRate at 226.
  r[213] = 0xf0; r[217] = loss == settings::Loss::Blackout ? 0x60 : 0x20;
  r[227] = 44;
  return r;
}
}
