#pragma once
#include "render_plan.h"
#include "json_stream_index.h"
#include "backup_stream.h"
#include <type_traits>
struct JsonMemory {
  std::string text;size_t at=0;
  int read(){return at<text.size()?static_cast<unsigned char>(text[at++]):-1;}
  int peek(){return at<text.size()?static_cast<unsigned char>(text[at]):-1;}
  size_t readBytes(char* out,size_t n){size_t i=0;for(;i<n&&at<text.size();++i)out[i]=text[at++];return i;}
  bool seek(size_t p){if(p>text.size())return false;at=p;return true;}size_t position(){return at;}
};
inline void renderTests(void (*checked)(bool,int)) {
#define R(v) checked((v),__LINE__)
  static_assert(std::is_trivially_copyable<render::Plan>::value,"Queue plans must not own heap data");
  auto owned=std::make_unique<studio::Library>();auto& lib=*owned;auto& f=lib.fixtures[0];f.used=true;std::strcpy(f.name,"PAR");
  auto& a=lib.scenes[30];a.used=true;std::strcpy(a.name,"Scene 31");a.mask.reset();a.mask.set(1);a.values[1]=255;
  auto& b=lib.scenes[31];b=a;std::strcpy(b.name,"Scene 32");b.values[1]=0;
  auto& show=lib.shows[7];show.used=true;show.count=2;show.loops=0;std::strcpy(show.name,"Chase 8");show.steps[0]={30,1000,1000};show.steps[1]={31,1000,1000};R(studio::valid(lib));
  studio::Player player;dmx::Frame from{};from[4]=77;R(player.start(lib,7,from,100));render::Plan plan;plan.base=from;plan.count=1;render::chase(plan.layers[0],lib,player);
  // The application player is never advanced: the prepared plan must keep playing.
  for(uint32_t now=100;now<60100;now+=25){auto expected=player;expected.update(lib,now);const auto frame=render::calculate(plan,now);R(frame[1]==expected.frame[1]&&frame[4]==77);}
  plan.layers[0].paused=true;const auto hold=render::calculate(plan,100);R(render::calculate(plan,60000)==hold);plan.layers[0].paused=false;
  plan.deadline=2000;R(render::calculate(plan,2000)==dmx::Frame{});plan.deadline=0;plan.blackout=true;R(render::calculate(plan,1000)==dmx::Frame{});plan.blackout=false;
  plan.layers[0].loops=1;R(render::calculate(plan,10000)[1]==0);
  plan=render::Plan{};plan.count=1;auto& l=plan.layers[0];l.movement=true;l.motion.count=1;l.motion.pattern=0;l.motion.low=20;l.motion.high=200;l.axes[0].channel=1;l.axes[0].fine=2;l.axes[0].minimum=20;l.axes[0].maximum=200;l.axes[0].origin=0;l.preview=true;l.expires=10000;
  R(render::calculate(plan,0)[1]==20);const auto end=render::calculate(plan,10000);R(render::calculate(plan,60000)==end);R(end[1]>=20&&end[1]<=200);
  plan=render::Plan{};plan.automatic=true;plan.width=7;plan.master=64;plan.address=8;plan.rgbOffset=2;R(render::calculate(plan,0)[8]==64&&render::calculate(plan,0)[10]==255);
  // Stream indexing/array iteration respects quoted delimiters and item boundaries.
  JsonMemory stream;stream.text=R"({"name":"quotes \" } ]","scenes":[null,{"name":"Scene","valuesHex":"00"}],"other":{"nested":[1,2]},"tail":true})";
  jsonstream::Index index;R(jsonstream::index(stream,index));R(index.find("scenes")>0&&index.find("missing")==0);DynamicJsonDocument item(4096);unsigned count=0;
  R(jsonstream::array(stream,index,"scenes",item,count,[&](JsonVariantConst v,unsigned i){return i==0?v.isNull():std::strcmp(v["name"]|"","Scene")==0;}));R(count==2);
  stream.text=R"({"scenes":[],"scenes":[]})";R(!jsonstream::index(stream,index));stream.text=R"({"scenes":[{"broken":1]]})";R(!jsonstream::index(stream,index));
  DynamicJsonDocument archive(98304);studio::writeLibrary(archive.to<JsonObject>(),lib);auto old=archive["scenes"].as<JsonArray>();while(old.size()>12)old.remove(old.size()-1);auto chases=archive["chases"].as<JsonArray>();while(chases.size()>4)chases.remove(chases.size()-1);auto restored=std::make_unique<studio::Library>();R(studio::readLibrary(archive.as<JsonObjectConst>(),*restored));R(!restored->scenes[31].used&&!restored->shows[7].used);
  auto snap=std::make_unique<backup::Snapshot>();snap->library=lib;backup::write(archive.to<JsonObject>(),*snap);JsonMemory input;serializeJson(archive,input.text);auto decoded=std::make_unique<backup::Snapshot>();R(backup::readStream(input,*decoded));R(decoded->library.scenes[31].used&&decoded->library.shows[7].used);
  archive["schema"]=6;archive["profiles"].as<JsonArray>().remove(4);auto oldScenes=archive["scenes"].as<JsonArray>();while(oldScenes.size()>12)oldScenes.remove(oldScenes.size()-1);auto oldShows=archive["chases"].as<JsonArray>();while(oldShows.size()>4)oldShows.remove(oldShows.size()-1);input.text.clear();serializeJson(archive,input.text);input.at=0;decoded.reset(new backup::Snapshot{});R(backup::readStream(input,*decoded));R(!decoded->library.scenes[31].used);

  // Dense 32-scene/8-chase backup with unique names: larger than the old 48 KiB cap.
  snap.reset(new backup::Snapshot{});DynamicJsonDocument profile(16000);auto root=profile.to<JsonObject>();root["manufacturer"]="Test";root["model"]="Dense";root["mode"]="32CH";root["reviewed"]=true;auto channels=root.createNestedArray("channels");
  for(unsigned i=0;i<32;++i){auto c=channels.createNestedObject();c["name"]="Channel "+std::to_string(i);c["function"]="generic";c["default"]=0;c["fade"]=false;}R(fixtures::read(root,snap->library.profiles[0]));
  for(unsigned i=0;i<8;++i){auto& fx=snap->library.fixtures[i];fx.used=true;fx.profile=3;fx.address=1+i*32;std::snprintf(fx.name,25,"Fixture %u",i);}
  for(unsigned i=0;i<512;++i)std::snprintf(snap->layout.names[i],25,"Unique channel %03u abcde",i);
  for(unsigned i=0;i<32;++i){auto& scene=snap->library.scenes[i];scene.used=true;std::snprintf(scene.name,25,"Dense scene %u",i);scene.mask.reset();for(unsigned c=1;c<=256;++c)if(c!=i+1){scene.mask.set(c);scene.values[c]=uint8_t(i*17+c);}}
  for(unsigned i=0;i<8;++i){auto& chase=snap->library.shows[i];chase.used=true;std::snprintf(chase.name,25,"Dense chase %u",i);chase.count=16;for(auto& step:chase.steps)step={31,600000,600000};}
  R(studio::valid(snap->library));
  backup::write(archive.to<JsonObject>(),*snap);
  R(!archive.overflowed());
  R(measureJson(archive)>49152&&measureJson(archive)<=backup::maxBytes);
  input.text.clear();serializeJson(archive,input.text);input.at=0;decoded.reset(new backup::Snapshot{});
  R(backup::readStream(input,*decoded));
  R(decoded->library.scenes[31].values==snap->library.scenes[31].values&&decoded->library.shows[7].count==16);

#undef R
}
