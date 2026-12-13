#pragma once
#include "studio_model.h"
namespace studio {
// Quarter-wave table in flash/rodata; interpolation uses integers only.
inline int32_t movementSine(uint16_t phase) {
  static constexpr int16_t quarter[]={0,804,1608,2410,3212,4011,4808,5602,6393,7179,7962,8739,9512,10278,11039,11793,12539,13279,14010,14732,15446,16151,16846,17530,18204,18868,19519,20159,20787,21403,22005,22594,23170,23731,24279,24811,25329,25832,26319,26790,27245,27683,28105,28510,28898,29268,29621,29956,30273,30571,30852,31113,31356,31580,31785,31971,32137,32285,32412,32521,32609,32678,32728,32757,32767};
  unsigned p=phase;bool negative=p>=32768;p&=32767;if(p>16384)p=32768-p;
  const unsigned index=p>>8,frac=p&255;
  const int32_t value=index==64?32767:quarter[index]+((int32_t(quarter[index+1])-quarter[index])*frac+128)/256;
  return negative?-value:value;
}
inline unsigned movementPosition(const Movement& m,unsigned index,uint64_t elapsed,bool fine=false) {
  const uint32_t cycle=m.cycle*100;
  uint16_t phase=uint16_t((elapsed%cycle)*65536/cycle);
  unsigned offset=m.pattern==0?unsigned(uint64_t(index)*65536*m.spread/(m.count*100)):m.pattern==2?(index%2)*32768:0;
  phase=uint16_t(phase+(m.reverse?0-offset:offset));
  const int64_t low=movementLow(m,index)*(fine?257:1),high=movementHigh(m,index)*(fine?257:1);
  const int64_t delta=(high-low)*(movementSine(uint16_t(phase-16384))+32767);
  return unsigned(low+(delta+(delta<0?-32767:32767))/65534);
}
inline uint8_t movementValue(const Movement& m,unsigned index,uint64_t elapsed){return uint8_t(movementPosition(m,index,elapsed));}
}
