#pragma once
#include "studio_library_json.h"
#include <cctype>
// Small root index. JSON grammar is first validated by the filtered metadata parser.
// Arrays are then decoded one item at a time; a dense show never occupies a second
// full JSON tree in RAM alongside the destination library.
namespace jsonstream {
struct Field { char name[49]{};uint32_t offset=0; };
struct Index { std::array<Field,32> fields{};unsigned count=0;uint32_t find(const char* key)const{for(unsigned i=0;i<count;++i)if(std::strcmp(fields[i].name,key)==0)return fields[i].offset;return 0;} };
template<class Input> int space(Input& in){while(in.peek()>=0&&std::isspace(static_cast<unsigned char>(in.peek())))in.read();return in.peek();}
template<class Input> bool skip(Input& in){
  char stack[8]{};unsigned depth=0;bool quoted=false,escape=false;const int first=space(in);if(first<0)return false;
  if(first!='{'&&first!='['&&first!='"'){while(in.peek()>=0&&in.peek()!=','&&in.peek()!='}'&&!std::isspace(static_cast<unsigned char>(in.peek())))in.read();return true;}
  while(in.peek()>=0){const char c=char(in.read());
    if(quoted){if(escape)escape=false;else if(c=='\\')escape=true;else if(c=='"'){quoted=false;if(!depth)return true;}continue;}
    if(c=='"'){quoted=true;continue;}if(c=='{'||c=='['){if(depth==8)return false;stack[depth++]=c;}
    else if(c=='}'||c==']'){if(!depth||stack[depth-1]!=(c=='}'?'{':'['))return false;if(!--depth)return true;}
  }return false;
}
template<class Input> bool index(Input& in,Index& out){
  out.count=0;in.seek(0);if(space(in)!='{'||in.read()!='{')return false;DynamicJsonDocument key(256);
  if(space(in)=='}'){in.read();return space(in)<0;}
  for(;;){if(out.count==out.fields.size()||space(in)!='"')return false;key.clear();if(deserializeJson(key,in)||!key.is<const char*>())return false;
    const auto text=key.as<JsonString>();if(text.size()>48||text.size()!=std::strlen(text.c_str())||out.find(text.c_str()))return false;
    if(space(in)!=':'||in.read()!=':')return false;space(in);auto& f=out.fields[out.count++];std::strcpy(f.name,text.c_str());f.offset=uint32_t(in.position());
    if(!skip(in))return false;const int end=space(in);if(end=='}'){in.read();return space(in)<0;}if(end!=',')return false;in.read();
  }
}
template<class Input,class Item> bool array(Input& in,const Index& idx,const char* key,JsonDocument& doc,unsigned& count,Item read){
  const auto pos=idx.find(key);if(!pos)return false;in.seek(pos);if(in.read()!='[')return false;count=0;if(space(in)==']'){in.read();return true;}
  for(;;){doc.clear();if(deserializeJson(doc,in,DeserializationOption::NestingLimit(8))||!read(doc.as<JsonVariantConst>(),count++))return false;
    const int end=space(in);if(end==']'){in.read();return true;}if(end!=',')return false;in.read();space(in);
  }
}
}
