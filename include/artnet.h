#pragma once
#include "settings.h"
#include <cstdint>
namespace artnet {
struct Stats {
  uint32_t received, accepted, invalid, ignored, conflicts, outOfOrder, polls, replies, sendErrors, filtered;
  bool active, socketOpen;
};
void begin(const settings::Config& config);
void update(uint32_t now, bool networkUsable);
Stats stats();
}
