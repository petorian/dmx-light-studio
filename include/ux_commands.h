#pragma once
#include "studio_model.h"
namespace studio {
enum class CaptureDestination { Ready,Stale,Occupied,NoPad };
inline CaptureDestination captureDestination(const Library& lib,unsigned index,unsigned expected,unsigned revision,bool assignPad,unsigned& pad) {
  pad=padCount;if(expected!=revision)return CaptureDestination::Stale;
  if(index>=sceneCount||lib.scenes[index].used)return CaptureDestination::Occupied;
  if(assignPad){for(unsigned i=0;i<padCount;++i)if(lib.pads[i].kind==PadKind::Empty){pad=i;break;}if(pad==padCount)return CaptureDestination::NoPad;}
  return CaptureDestination::Ready;
}
inline bool fixtureDimmers(const Library& lib,control::Engine& e,unsigned index,uint8_t value,bool locked){
  if(locked||e.mode!=control::Mode::Manual||index>=fixtureCount||!lib.fixtures[index].used)return false;
  const auto& f=lib.fixtures[index];bool found=false;for(unsigned off=0;off<width(f.profile,lib);++off)if(fixtures::channel(f.profile,off,lib.profiles).function==fixtures::Function::Dimmer){e.manual[f.address+off]=value;found=true;}
  if(found)++e.revision;return found;
}
}
