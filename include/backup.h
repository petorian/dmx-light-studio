#pragma once
#include <string>
namespace backup {
bool recover(bool& restored);
const char* prepareExport();
int command(const std::string& body,const std::string& owner,std::string& message);
bool pending();
void update();
}
