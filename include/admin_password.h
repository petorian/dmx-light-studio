#pragma once
#include <cstdint>
#include <string>

namespace adminauth {
// Count Unicode scalar values, reject controls and malformed/overlong UTF-8.
inline bool validPassword(const std::string& value) {
  if (value.size()>256) return false;
  unsigned count=0; bool visible=false;
  for (size_t i=0;i<value.size();) {
    uint32_t cp=static_cast<uint8_t>(value[i++]); unsigned extra=0; uint32_t minimum=0;
    if (cp>=0xc2 && cp<=0xdf) { cp&=31; extra=1; minimum=0x80; }
    else if (cp>=0xe0 && cp<=0xef) { cp&=15; extra=2; minimum=0x800; }
    else if (cp>=0xf0 && cp<=0xf4) { cp&=7; extra=3; minimum=0x10000; }
    else if (cp>=0x80) return false;
    if (i+extra>value.size()) return false;
    while (extra--) { const auto b=static_cast<uint8_t>(value[i++]); if ((b&0xc0)!=0x80) return false; cp=(cp<<6)|(b&63); }
    if (cp<minimum || cp>0x10ffff || (cp>=0xd800 && cp<=0xdfff) || cp<32 || (cp>=127 && cp<=159)) return false;
    visible|=cp!=32;
    if (++count>64) return false;
  }
  return count>=8 && visible;
}
bool begin(const char* legacyPassword=nullptr);
bool enrolled();
bool verify(const std::string& password);
bool basic(const std::string& authorization);
// One bounded background job. Tickets prevent a closed/reused client consuming another result.
enum class BasicStart { Busy, Invalid, Queued };
BasicStart startBasic(const std::string& authorization,uint32_t& ticket);
bool basicAvailable();
bool basicDone(uint32_t ticket);
bool takeBasic(uint32_t ticket,bool& valid);
void cancelBasic(uint32_t ticket);
bool change(const std::string& password);
}
