#pragma once
#include <string>
#include "scheduler_model.h"
namespace scheduler {
void begin();
void update();
std::string status();
int command(const std::string& json,std::string& message);
bool release();
bool locked();
uint32_t deadline();
const schedule::Plan& plan();
bool restorePlan(const schedule::Plan& value);
}
