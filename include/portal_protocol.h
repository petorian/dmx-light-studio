#pragma once
#include "settings.h"
#include <string>
#include <array>
#include <cctype>

namespace portal {
constexpr size_t maxRequest = 6144, maxHeaders = 1536, maxBody = 4096;
enum class State { Pending, Complete, Invalid };
struct Request {
  std::string method, path, authorization, contentType, host, origin, wsKey, wsVersion, cookies, csrf;
  bool upgrade = false, connectionUpgrade = false, acceptsGzip = false, studioState = false;
  size_t bodyOffset = 0, bodySize = 0;
};
inline std::string lower(std::string v) {
  for (auto& c : v) c = char(std::tolower(static_cast<unsigned char>(c)));
  return v;
}
inline std::string trim(std::string v) {
  while (!v.empty() && (v.back() == ' ' || v.back() == '\t')) v.pop_back();
  const size_t p = v.find_first_not_of(" \t");
  return p == std::string::npos ? "" : v.substr(p);
}
inline bool acceptsGzip(const std::string& header) {
  const auto value=lower(header);size_t pos=0;
  while(pos<value.size()) {
    const auto end=value.find(',',pos),stop=end==std::string::npos?value.size():end;
    const auto item=trim(value.substr(pos,stop-pos));const auto semicolon=item.find(';');
    if(trim(item.substr(0,semicolon))=="gzip") {
      const auto q=item.find("q=",semicolon==std::string::npos?item.size():semicolon);
      if(q==std::string::npos)return true;
      const auto quality=trim(item.substr(q+2));
      return !quality.empty()&&quality.find_first_not_of("0.")!=std::string::npos;
    }
    pos=stop+1;
  }
  return false;
}
inline State parse(const char* bytes, size_t n, Request& r) {
  if (!bytes || n > maxRequest) return State::Invalid;
  const std::string raw(bytes, n);
  if (raw.find('\0') != std::string::npos) return State::Invalid;
  const size_t end = raw.find("\r\n\r\n");
  if (end == std::string::npos) return n >= maxHeaders ? State::Invalid : State::Pending;
  if (end + 4 > maxHeaders) return State::Invalid;
  const size_t line = raw.find("\r\n");
  if (line == std::string::npos || line > end) return State::Invalid;
  const auto first = raw.substr(0, line);
  const size_t a = first.find(' '), b = first.find(' ', a == std::string::npos ? 0 : a+1);
  if (a == std::string::npos || b == std::string::npos || first.substr(b+1) != "HTTP/1.1") return State::Invalid;
  r = Request{}; r.method = first.substr(0, a); r.path = first.substr(a+1, b-a-1);
  bool lengthSeen = false, authSeen = false, typeSeen = false;
  size_t pos = line+2;
  while (pos < end) {
    const size_t stop = raw.find("\r\n", pos), colon = raw.find(':', pos);
    if (stop == std::string::npos || colon == std::string::npos || colon >= stop) return State::Invalid;
    const auto key = lower(raw.substr(pos, colon-pos)), value = trim(raw.substr(colon+1, stop-colon-1));
    if (key == "transfer-encoding") return State::Invalid;
    if (key == "content-length") {
      uint32_t length = 0;
      if (lengthSeen || !settings::number(value.c_str(), maxBody, length)) return State::Invalid;
      r.bodySize = length; lengthSeen = true;
    } else if (key == "authorization") {
      if (authSeen || value.size() > 128) return State::Invalid;
      r.authorization = value; authSeen = true;
    } else if (key == "content-type") {
      if (typeSeen) return State::Invalid;
      r.contentType = trim(lower(value.substr(0,value.find(';')))); typeSeen = true;
    } else if (key == "host") { if (!r.host.empty()) return State::Invalid; r.host=lower(value);
    } else if (key == "origin") { if (!r.origin.empty()) return State::Invalid; r.origin=lower(value);
    } else if (key == "upgrade") { r.upgrade=lower(value)=="websocket";
    } else if (key == "connection") { r.connectionUpgrade=lower(value).find("upgrade")!=std::string::npos;
    } else if (key == "sec-websocket-key") { if (!r.wsKey.empty()) return State::Invalid; r.wsKey=value;
    } else if (key == "sec-websocket-version") { r.wsVersion=value;
    } else if (key == "cookie") { if (!r.cookies.empty()) return State::Invalid; r.cookies=value;
    } else if (key == "accept-encoding") { r.acceptsGzip=acceptsGzip(value);
    } else if (key == "x-studio-state") { r.studioState=value=="1";
    } else if (key == "x-csrf-token") { if (!r.csrf.empty()) return State::Invalid; r.csrf=value;
    }
    pos = stop+2;
  }
  if (r.method == "POST" && (!lengthSeen || (r.contentType != "application/x-www-form-urlencoded" && !((r.path=="/api/studio" || r.path=="/api/show" || r.path=="/api/schedule" || r.path=="/api/backup") && r.contentType=="application/json")))) return State::Invalid;
  if (r.method == "GET" && r.bodySize != 0) return State::Invalid;
  r.bodyOffset = end+4;
  if (n > r.bodyOffset + r.bodySize) return State::Invalid; // No pipelining.
  return n == r.bodyOffset + r.bodySize ? State::Complete : State::Pending;
}
inline int hex(char c) {
  if (c >= '0' && c <= '9') return c-'0';
  if (c >= 'A' && c <= 'F') return c-'A'+10;
  if (c >= 'a' && c <= 'f') return c-'a'+10;
  return -1;
}
inline bool decode(const std::string& value, std::string& out) {
  out.clear();
  for (size_t i = 0; i < value.size(); ++i) {
    unsigned char c = value[i];
    if (c == '+') c = ' ';
    else if (c == '%') {
      if (i+2 >= value.size()) return false;
      const int a = hex(value[i+1]), b = hex(value[i+2]);
      if (a < 0 || b < 0) return false;
      c = static_cast<unsigned char>(a*16+b); i += 2;
    }
    if (c == 0 || c < 32 || c == 127) return false;
    out += char(c);
    if (out.size() > 96) return false;
  }
  return true;
}
struct Field { std::string key, value; };
struct Form {
  std::array<Field, 16> fields{}; size_t count = 0;
  const char* get(const char* key) const {
    for (size_t i = 0; i < count; ++i) if (fields[i].key == key) return fields[i].value.c_str();
    return nullptr;
  }
};
inline bool form(const char* body, size_t n, Form& out) {
  out = Form{};
  const std::string raw(body, n);
  size_t pos = 0;
  while (pos < n) {
    if (out.count == out.fields.size()) return false;
    const size_t end = raw.find('&', pos), stop = end == std::string::npos ? n : end;
    const size_t eq = raw.find('=', pos);
    if (eq == std::string::npos || eq >= stop) return false;
    auto& field = out.fields[out.count];
    if (!decode(raw.substr(pos, eq-pos), field.key) || field.key.empty() || field.key.size() > 24 ||
        !decode(raw.substr(eq+1, stop-eq-1), field.value) || out.get(field.key.c_str())) return false;
    ++out.count; pos = stop+1;
  }
  return true;
}
inline bool equal(const std::string& a, const std::string& b) {
  if (a.size() != b.size()) return false;
  unsigned diff = 0;
  for (size_t i = 0; i < a.size(); ++i) diff |= static_cast<unsigned char>(a[i] ^ b[i]);
  return diff == 0;
}
inline std::string escape(const std::string& v) {
  std::string out;
  for (char c : v) {
    switch (c) {
      case '&': out += "&amp;"; break; case '<': out += "&lt;"; break;
      case '>': out += "&gt;"; break; case '"': out += "&quot;"; break;
      case '\'': out += "&#39;"; break; default: out += c;
    }
  }
  return out;
}
inline bool configure(const Form& f, const settings::Config& previous, settings::Config& result) {
  const char* required[] = {"ssid", "password", "hostname", "universe", "timeout", "loss", "static"};
  for (auto key : required) if (!f.get(key)) return false;
  result = previous;
  const auto copy = [](char* out, size_t capacity, const char* value) {
    if (std::strlen(value) >= capacity) return false;
    std::strcpy(out, value); return true;
  };
  if (!copy(result.ssid, sizeof(result.ssid), f.get("ssid")) || !result.ssid[0] ||
      !copy(result.hostname, sizeof(result.hostname), f.get("hostname"))) return false;
  if (*f.get("password")) {
    if (!copy(result.password, sizeof(result.password), f.get("password"))) return false;
  } else if (std::strcmp(previous.ssid, result.ssid) != 0) return false;
  uint32_t u = 0, t = 0, l = 0, s = 0;
  if (!settings::number(f.get("universe"), 32767, u) ||
      !settings::number(f.get("timeout"), 30000, t) ||
      !settings::number(f.get("loss"), 1, l) || !settings::number(f.get("static"), 1, s)) return false;
  result.universe = uint16_t(u); result.timeoutMs = uint16_t(t);
  result.loss = static_cast<settings::Loss>(l); result.staticIp = uint8_t(s);
  if(const char* source=f.get("artnetSource")) {
    std::memset(result.allowedSource,0,4);
    if(*source && (!settings::parseIp(source,result.allowedSource) || !settings::unicast(result.allowedSource))) return false;
  }
  if (result.staticIp) {
    const char* keys[] = {"ip", "gateway", "mask", "dns"};
    uint8_t* ips[] = {result.ip, result.gateway, result.mask, result.dns};
    for (size_t i = 0; i < 4; ++i) if (!f.get(keys[i]) || !settings::parseIp(f.get(keys[i]), ips[i])) return false;
  }
  return settings::valid(result);
}
}
