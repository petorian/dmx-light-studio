#pragma once
#include <cstdint>

namespace config {
constexpr char version[] = "0.25.5-profile-examples";
constexpr int txPin = 1;
constexpr int ledPin = 35; // AtomS3 Lite, not the LCD AtomS3 LED_BUILTIN.
constexpr int buttonPin = 41;
constexpr uint32_t baud = 250000;
constexpr uint32_t breakUs = 176;
constexpr uint32_t mabUs = 16;
constexpr uint32_t framePeriodMs = 25; // 40 Hz, with a pinned 1 ms RTOS tick.
constexpr uint32_t stepMs = 2000;
constexpr uint8_t level = 64;
}
