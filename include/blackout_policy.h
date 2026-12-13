#pragma once
#include "dmx_frame.h"
#include <bitset>
namespace dmx {
// Fixed-size snapshot: applying blackout never reads JSON or allocates memory.
struct Blackout {
  std::bitset<513> keep;
  Frame values{};
  void apply(Frame& frame) const {
    for(unsigned c=1;c<=512;++c)if(!keep[c])frame[c]=values[c];
    frame[0]=0;
  }
};
}
