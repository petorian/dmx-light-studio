#pragma once
#include "dmx_frame.h"

namespace dmx {
struct Stats { uint32_t frames; uint32_t errors; bool failed; uint32_t maxGapUs=0,late=0; };
// Call once before publish(). Only the output task accesses esp_dmx.
bool begin();
bool publish(const Frame& frame);
Stats stats();
}
