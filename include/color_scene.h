#pragma once
#include "studio_model.h"
namespace studio {
// Resolve fixture selections once, at command time. The render loop only copies
// the resulting masked frame; no profile parsing, allocations or new clock.
inline bool colorScene(const Library& lib,unsigned selection,const std::array<uint8_t,4>& rgbw,bool dimmers,uint8_t level,Scene& scene) {
  if(!selection||selection>255)return false;
  scene=Scene{};scene.used=true;scene.mask.reset();std::strcpy(scene.name,"Color");
  for(unsigned i=0;i<fixtureCount;++i)if(selection&(1u<<i)){
    const auto& f=lib.fixtures[i];if(!f.used||!f.address||!fixtures::automated(f.profile,lib.profiles))return false;
    std::array<uint8_t,33> groups{};const unsigned size=width(f.profile,lib);
    for(unsigned off=0;off<size;++off){const auto c=fixtures::channel(f.profile,off,lib.profiles);if(c.group&&c.group<=32)groups[c.group]|=uint8_t(1u<<(unsigned(c.function)-unsigned(fixtures::Function::Red)));}
    bool found=false;for(auto g:groups)found|=(g&7)==7;if(!found)return false;
    for(unsigned off=0;off<size;++off){const auto c=fixtures::channel(f.profile,off,lib.profiles);const unsigned address=f.address+off;if(address>512)return false;
      if(c.group&&c.group<=32&&(groups[c.group]&7)==7){const unsigned part=unsigned(c.function)-unsigned(fixtures::Function::Red);scene.mask.set(address);scene.values[address]=uint8_t(std::min(255u,unsigned(rgbw[part])+(part<3&&!(groups[c.group]&8)?rgbw[3]:0)));}
      else if(dimmers&&c.function==fixtures::Function::Dimmer){scene.mask.set(address);scene.values[address]=level;}
    }
  }
  return sceneValid(lib,scene);
}
}
