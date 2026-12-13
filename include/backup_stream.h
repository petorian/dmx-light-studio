#pragma once
#include "backup_model.h"
#include "studio_library_stream.h"
namespace backup {
template<class Input> bool readStream(Input& file,Snapshot& snapshot){
  unsigned schema=0;
  {DynamicJsonDocument doc(JSON_ARRAY_SIZE(512)+JSON_OBJECT_SIZE(64)+JSON_ARRAY_SIZE(8)+8*JSON_OBJECT_SIZE(3)+16000);StaticJsonDocument<512> filter;
    for(const char* key:{"format","schema","network","channelNames","groups","schedule"})filter[key]=true;
    if(deserializeJson(doc,file,DeserializationOption::Filter(filter),DeserializationOption::NestingLimit(8))||!doc.is<JsonObject>()||!backup::read(doc.as<JsonObjectConst>(),snapshot,false))return false;schema=doc["schema"].as<unsigned>();}
  if(!studio::readLibraryStream(file,snapshot.library,schema))return false;
  const auto& lib=snapshot.library;
  return studio::valid(lib)&&(!snapshot.plan.target||(snapshot.plan.show<studio::showCount?lib.shows[snapshot.plan.show].used:lib.sequences[snapshot.plan.show-studio::showCount].used));
}
}
