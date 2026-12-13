#pragma once
#include <ArduinoJson.h>
#include "scheduler_model.h"
namespace schedule {
inline bool readBrowserTime(JsonVariantConst value,int64_t& utc){
  if(!value.is<int64_t>())return false;
  const auto next=value.as<int64_t>();if(!validBrowserTime(next))return false;
  utc=next;return true;
}
}
