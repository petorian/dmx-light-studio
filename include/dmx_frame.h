#pragma once
#include <array>
#include <cstddef>
#include <cstdint>

namespace dmx {
constexpr size_t channels = 512;
using Frame = std::array<uint8_t, channels + 1>;

// Channel 0 is reserved for the start code. Failed writes leave the frame intact.
inline bool setChannel(Frame& frame, size_t channel, uint8_t value) {
  if (channel < 1 || channel > channels) return false;
  frame[channel] = value;
  return true;
}

inline Frame testFrame(uint8_t step, uint8_t level) {
  Frame frame{};
  if (step < 4) setChannel(frame, step + 1, level);
  return frame;
}
inline uint8_t testStep(uint32_t elapsedMs, uint32_t stepMs) {
  return static_cast<uint8_t>((elapsedMs / stepMs) % 5);
}
}
