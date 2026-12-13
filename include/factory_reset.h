#pragma once
#include <cstdint>
namespace factoryreset {
void begin();
bool update(uint32_t now);
uint32_t ledColor(uint32_t now);
bool active();
}
