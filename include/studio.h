#pragma once
#include "studio_model.h"
#include "render_plan.h"
#include <string>
namespace studio {
void begin();
void update(uint32_t now);
void prepare(render::Plan& plan);
const Library& library();
bool triggerReserved(unsigned channel);
std::string profiles(const char* builtins);
std::string catalog();
std::string status();
std::string exportItem(const std::string& kind,unsigned index);
std::string exportPresets();
int command(const std::string& json,std::string& message);
void cancel();
void disconnectEffects(int owner);
std::string effectCommand(const std::string& json,int owner,uint32_t now);
bool address(unsigned next);
bool color(unsigned index,unsigned group,unsigned expected,const std::array<uint8_t,4>& values,unsigned components);
bool timedStart(unsigned index,uint32_t now);
bool saved();
bool restoreLibrary(const Library& value);
}
