#pragma once
#include "dmx_frame.h"
#include "blackout_policy.h"
#include <algorithm>
#include <cstring>

namespace control {
enum class Mode { ArtNet, Manual, Automatic, Playback, Scheduled };
inline const char* modeName(Mode mode) {
  return mode == Mode::Manual ? "manual" : mode == Mode::Automatic ? "auto" : mode == Mode::Playback ? "show" : mode==Mode::Scheduled?"scheduled":"artnet";
}
class Engine {
 public:
  Mode mode = Mode::ArtNet;
  bool blackout = false;
  dmx::Blackout blackoutPolicy;
  uint8_t master = 64;
  uint16_t address = 1;
  uint8_t rgbOffset=0, fixtureWidth=4;
  std::array<uint16_t,8> sevenAddresses{};
  uint32_t revision = 0, programSince = 0;
  uint16_t stepMs = 2000;
  std::array<bool,513> masterChannels=[] { std::array<bool,513> a{}; for (size_t i=1;i<=4;++i) a[i]=true; return a; }();
  dmx::Frame manual{}, external{}, playback{};
  void setMode(Mode next, uint32_t now) {
    if (mode == next) return;
    mode = next;
    if (next == Mode::Manual) { manual.fill(0); for (auto a:sevenAddresses) if (a) manual[a]=255; }
    if (next == Mode::Automatic) programSince = now;
    ++revision;
  }
  bool setChannel(size_t channel, unsigned value) {
    if (mode != Mode::Manual || channel < 1 || channel > 512 || value > 255) return false;
    manual[channel] = uint8_t(value); ++revision; return true;
  }
  bool rgbw(unsigned r, unsigned g, unsigned b, unsigned w) {
    if (!fixtureWidth || mode != Mode::Manual || r > 255 || g > 255 || b > 255 || w > 255) return false;
    const unsigned start=address+rgbOffset;
    manual[start] = uint8_t(r); manual[start+1] = uint8_t(g);
    manual[start+2] = uint8_t(b); manual[start+3] = uint8_t(w); ++revision; return true;
  }
  bool setMaster(unsigned value) {
    if (mode == Mode::ArtNet || value > 255) return false;
    master = uint8_t(value); ++revision; return true;
  }
  bool setAddress(unsigned next) {
    if (!fixtureWidth || next < 1 || next+fixtureWidth-1 > 512) return false;
    if (next == address) return true;
    uint8_t values[7]{}; std::copy_n(manual.begin()+address,fixtureWidth,values);
    std::fill_n(manual.begin()+address,fixtureWidth,0);
    std::fill_n(masterChannels.begin()+address,fixtureWidth,false);
    address = uint16_t(next);
    std::copy_n(values,fixtureWidth,manual.begin()+address); ++revision; return true;
  }
  bool setSpeed(unsigned value) {
    if (value < 250 || value > 10000) return false;
    stepMs = uint16_t(value); ++revision; return true;
  }
  void setBlackout(bool value) { blackout = value; ++revision; }
  bool clear() {
    if (mode != Mode::Manual) return false;
    manual.fill(0); ++revision; return true;
  }
  void receive(const dmx::Frame& frame) { external = frame; external[0] = 0; ++revision; }
  dmx::Frame output(uint32_t now) const {
    auto frame=sourceOutput(now);
    if(blackout)blackoutPolicy.apply(frame);
    return frame;
  }
  dmx::Frame sourceOutput(uint32_t now) const {
    dmx::Frame frame{};
    if (mode == Mode::ArtNet) return external;
    if (mode == Mode::Playback || mode==Mode::Scheduled) return playback;
    if (mode == Mode::Manual) frame = manual;
    else {
      const auto step = dmx::testStep(now-programSince,stepMs);
      if (fixtureWidth==7) frame[address]=255;
      if (fixtureWidth && step < 4) frame[address+rgbOffset+step] = 255;
    }
    for (size_t i=1;i<=512;++i) if (masterChannels[i] || (fixtureWidth==4 && i>=address && i<address+4u))
      frame[i] = uint8_t((uint16_t(frame[i])*master+127)/255);
    frame[0] = 0;
    return frame;
  }
};

struct Group { char name[25]{}; uint16_t first = 1, last = 32; };
struct Layout {
  char names[512][25]{};
  Group groups[8]{};
};
inline bool validLabel(const char* label, size_t max = 24) {
  if (!label) return false;
  size_t n=0;
  while (n<=max && label[n]) ++n;
  if (n>max) return false;
  for (size_t i=0;i<n;++i) {
    const uint8_t c=uint8_t(label[i]);
    if (c<32 || c==127) return false;
    if (c<128) continue;
    const size_t count=c>=0xc2 && c<=0xdf?1:c>=0xe0 && c<=0xef?2:c>=0xf0 && c<=0xf4?3:0;
    if (!count || i+count>=n) return false;
    const uint8_t first=uint8_t(label[i+1]);
    if ((c==0xe0 && first<0xa0) || (c==0xed && first>=0xa0) ||
        (c==0xf0 && first<0x90) || (c==0xf4 && first>=0x90)) return false;
    for (size_t j=1;j<=count;++j) if ((uint8_t(label[i+j])&0xc0)!=0x80) return false;
    i+=count;
  }
  return true;
}
inline bool validLayout(const Layout& layout) {
  for (const auto& name : layout.names) if (!validLabel(name)) return false;
  for (const auto& group : layout.groups)
    if (!validLabel(group.name) || group.first < 1 || group.last > 512 || group.first > group.last) return false;
  return true;
}
}
