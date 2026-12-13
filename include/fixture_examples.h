#pragma once
#include "studio_model.h"
namespace studio {
template<size_t N> bool loadExampleProfiles(Library& lib,const char* const (&examples)[N]) {
  static_assert(N<=fixtures::customCount,"Examples must fit normal editable profile slots");
  fixtures::Catalog profiles;DynamicJsonDocument item(16000);
  for(size_t i=0;i<N;++i){item.clear();if(deserializeJson(item,examples[i])||!fixtures::read(item.as<JsonVariantConst>(),profiles[i]))return false;}
  if(!fixtures::valid(profiles))return false;
  lib.profiles=std::move(profiles);return true;
}
}
