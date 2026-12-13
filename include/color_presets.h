#pragma once
#include "controller.h"
#include <array>
namespace colors {
constexpr size_t count=8;
struct Preset { char name[25]{}; uint8_t values[4]{}; bool used=false; };
using Presets=std::array<Preset,count>;
inline Presets defaults() {
  Presets out{};const char* names[]={"Red","Green","Blue","White","Yellow","Cyan","Purple","Orange"};
  const uint8_t values[][4]={{255,0,0,0},{0,255,0,0},{0,0,255,0},{0,0,0,255},{255,255,0,0},{0,255,255,0},{180,0,255,0},{255,90,0,0}};
  for(unsigned i=0;i<count;++i) {std::strcpy(out[i].name,names[i]);std::memcpy(out[i].values,values[i],4);out[i].used=true;}return out;
}
inline bool valid(const Presets& presets) { for(const auto& p:presets) if(p.used && (!control::validLabel(p.name)||!p.name[0])) return false; return true; }
}
