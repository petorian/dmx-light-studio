#pragma once
#include <array>
#include <cstdint>
#include <string>
#include <cstring>

namespace authentication {
constexpr uint32_t lifetimeMs=24u*60u*60u*1000u;
constexpr char cookieName[]="dmx_session";
inline std::string trim(std::string value) {
  const auto first=value.find_first_not_of(" \t");
  if (first==std::string::npos) return {};
  const auto last=value.find_last_not_of(" \t");
  return value.substr(first,last-first+1);
}
inline bool validToken(const std::string& value) {
  if (value.size()!=32) return false;
  for (char c:value) if (!((c>='0'&&c<='9')||(c>='a'&&c<='f'))) return false;
  return true;
}
inline std::string cookieToken(const std::string& cookies) {
  std::string token;
  bool found=false;
  size_t position=0;
  while (position<cookies.size()) {
    const auto end=cookies.find(';',position);
    const auto field=cookies.substr(position,end==std::string::npos?end:end-position);
    const auto equals=field.find('=');
    if (equals!=std::string::npos && trim(field.substr(0,equals))==cookieName) {
      if (found) return {};
      found=true; token=trim(field.substr(equals+1));
    }
    if (end==std::string::npos) break;
    position=end+1;
  }
  return validToken(token)?token:std::string{};
}
inline bool equalToken(const char* stored,const std::string& candidate) {
  if (candidate.size()!=32) return false;
  unsigned diff=0;
  for (size_t i=0;i<32;++i) diff|=uint8_t(stored[i])^uint8_t(candidate[i]);
  return diff==0;
}
class Sessions {
  struct Entry { char token[33]{}; uint32_t issued=0; bool used=false; };
  std::array<Entry,8> entries{};
 public:
  void expire(uint32_t now) {
    // Called continuously, so signed subtraction tolerates a stale loop
    // snapshot while retaining normal 24-hour expiry across millis wrap.
    for (auto& entry:entries) if (entry.used && int32_t(now-entry.issued)>=int32_t(lifetimeMs)) entry.used=false;
  }
  bool issue(const std::string& token,uint32_t now) {
    if (!validToken(token)) return false;
    expire(now);
    Entry* target=nullptr;
    for (auto& entry:entries) if (!entry.used) { target=&entry; break; }
    if (!target) {
      target=&entries[0];
      for (auto& entry:entries) if (uint32_t(now-entry.issued)>uint32_t(now-target->issued)) target=&entry;
    }
    std::memcpy(target->token,token.c_str(),33); target->issued=now; target->used=true;
    return true;
  }
  bool accepts(const std::string& token,uint32_t now) {
    if (!validToken(token)) return false;
    expire(now);
    for (const auto& entry:entries) if (entry.used && equalToken(entry.token,token)) return true;
    return false;
  }
};
inline std::string cookieHeader(const std::string& token) {
  if (!validToken(token)) return {};
  return "Set-Cookie: "+std::string(cookieName)+"="+token+"; Path=/; HttpOnly; SameSite=Strict; Max-Age=86400\r\n";
}
}
