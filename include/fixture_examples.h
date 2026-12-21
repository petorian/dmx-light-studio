#pragma once
#include "studio_model.h"
namespace studio {
inline bool seedEuroliteProfile(Library& lib) {
  // Slot five replaces the former built-in ID, preserving patched fixtures.
  StaticJsonDocument<768> doc;
  const char* profile=R"({"manufacturer":"Eurolite","model":"Confetti Shot DMX","mode":"1CH","reviewed":false,"channels":[{"name":"Confetti trigger","function":"trigger","default":0,"fade":false,"ranges":[{"min":0,"max":127,"name":"Idle"},{"min":128,"max":255,"name":"Fire"}]}]})";
  return !deserializeJson(doc,profile)&&fixtures::read(doc.as<JsonVariantConst>(),lib.profiles.back());
}
template<size_t N> bool loadExampleProfiles(Library& lib,const char* const (&examples)[N]) {
  static_assert(N<=fixtures::customCount,"Examples must fit normal editable profile slots");
  fixtures::Catalog profiles;DynamicJsonDocument item(16000);
  for(size_t i=0;i<N;++i){item.clear();if(deserializeJson(item,examples[i])||!fixtures::read(item.as<JsonVariantConst>(),profiles[i]))return false;}
  if(!fixtures::valid(profiles))return false;
  lib.profiles=std::move(profiles);return true;
}
}
