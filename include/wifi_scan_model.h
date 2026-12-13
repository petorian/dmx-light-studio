#pragma once
#include "controller.h"
namespace wifiscan {
constexpr unsigned limit=24;
struct Item {char ssid[33]{};int16_t rssi=-127;uint8_t auth=0;bool supported=false;};
struct Results {
  std::array<Item,limit> items{};unsigned count=0;
  void clear(){count=0;}
  void add(const char* ssid,int rssi,unsigned auth,bool supported){
    if(!ssid||!*ssid||!control::validLabel(ssid,32))return;
    Item item;std::strcpy(item.ssid,ssid);item.rssi=int16_t(rssi);item.auth=uint8_t(auth);item.supported=supported;
    for(unsigned i=0;i<count;++i)if(std::strcmp(items[i].ssid,ssid)==0){if((supported&&!items[i].supported)||(supported==items[i].supported&&rssi>items[i].rssi))items[i]=item;sort();return;}
    if(count<limit)items[count++]=item;else if(rssi>items[count-1].rssi)items[count-1]=item;sort();
  }
  void sort(){std::sort(items.begin(),items.begin()+count,[](const Item& a,const Item& b){return a.rssi>b.rssi;});}
};
}
