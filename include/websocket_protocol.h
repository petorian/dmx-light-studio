#pragma once
#include <cstdint>
#include <cstddef>
#include <string>
#include <cstring>

namespace websocket {
enum class State { Pending, Complete, Invalid };
struct Frame { uint8_t opcode = 0; size_t length = 0, offset = 0, consumed = 0; uint8_t mask[4]{}; };
inline State parse(const uint8_t* bytes, size_t n, Frame& frame) {
  if (!bytes || n < 2) return State::Pending;
  if ((bytes[0]&0x70) || !(bytes[0]&0x80) || !(bytes[1]&0x80)) return State::Invalid;
  frame=Frame{}; frame.opcode=bytes[0]&15;
  if (frame.opcode!=1 && frame.opcode!=2 && frame.opcode!=8 && frame.opcode!=9 && frame.opcode!=10) return State::Invalid;
  size_t size=bytes[1]&127, offset=2;
  if (size==127) return State::Invalid; // All application/control frames are bounded to 1024 bytes.
  if (size==126) {
    if (n<4) return State::Pending;
    size=size_t(bytes[2])*256+bytes[3]; offset=4;
    if (size<126) return State::Invalid;
  }
  if (size>1024 || (frame.opcode>=8 && size>125) || (frame.opcode==8 && size==1)) return State::Invalid;
  if (n<offset+4+size) return State::Pending;
  std::memcpy(frame.mask,bytes+offset,4);
  frame.offset=offset+4; frame.length=size; frame.consumed=frame.offset+size;
  return State::Complete;
}
inline std::string payload(const uint8_t* bytes, const Frame& frame) {
  std::string value(frame.length,'\0');
  for (size_t i=0;i<frame.length;++i) value[i]=char(bytes[frame.offset+i]^frame.mask[i%4]);
  return value;
}
inline std::string encode(uint8_t opcode, const std::string& value) {
  if (value.size()>8192) return {};
  std::string frame;
  frame.reserve(value.size()+4); frame+=char(0x80|opcode);
  if (value.size()<126) frame+=char(value.size());
  else { frame+=char(126); frame+=char(value.size()>>8); frame+=char(value.size()&255); }
  return frame+value;
}
inline bool sameOrigin(std::string host, std::string origin) {
  const auto trimPort=[](std::string value) {
    if (value.size()>3 && value.substr(value.size()-3)==":80") value.resize(value.size()-3);
    return value;
  };
  return !host.empty() && trimPort(origin)=="http://"+trimPort(host);
}
}
