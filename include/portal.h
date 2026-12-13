#pragma once
#include "settings.h"
#include <cstdint>
namespace portal {
bool begin(const char* secret, const settings::Config& config);
void update(uint32_t now);
void end();
void disconnectClients();
bool rebind();
bool restartPending();
}
