#pragma once
#include "render_plan.h"
namespace realtime {
struct Stats { uint32_t ticks=0,changes=0,maxGapUs=0,maxWorkUs=0,late=0,sequence=0; bool ready=false; };
bool begin();
void submit(const render::Plan& plan);
bool retire(); // Acknowledged barrier before modifying scenes referenced by a plan.
void output(dmx::Frame& frame);
Stats stats();
}
