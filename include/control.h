#pragma once
#include "controller.h"
namespace control {
void begin();
Engine& engine();
const Layout& layout();
const dmx::Frame& output();
void update(uint32_t now,bool force=false);
bool setName(unsigned channel, const char* name);
bool setGroup(unsigned index, const char* name, unsigned first, unsigned last);
bool saveLayout();
bool layoutDirty();
bool restoreLayout(const Layout& value);
}
