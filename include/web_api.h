#pragma once
#include "portal_protocol.h"
#include <string>
namespace webapi {
std::string state(bool compact=false);
std::string layout();
int command(const portal::Form& form, std::string& message);
std::string quoted(const std::string& value);
}
