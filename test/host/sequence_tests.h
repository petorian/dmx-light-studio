#pragma once
#include "render_plan.h"
#include "studio_library_stream.h"
inline void sequenceTests(void (*checked)(bool,int)){
#define Q(v) checked((v),__LINE__)
  auto lib=std::make_unique<studio::Library>();auto& f=lib->fixtures[0];f.used=true;f.profile=0;f.address=1;std::strcpy(f.name,"PAR");
  for(unsigned i=0;i<2;++i){auto& scene=lib->scenes[i];scene.used=true;std::strcpy(scene.name,i?"Blue":"Red");scene.mask.reset();scene.mask.set(1);scene.mask.set(3);scene.values[i?3:1]=200;}
  auto& chase=lib->shows[0];chase.used=true;std::strcpy(chase.name,"Colors");chase.count=2;chase.loops=1;chase.steps[0]={0,100,100};chase.steps[1]={1,100,100};
  auto& show=lib->sequences[0];show.used=true;std::strcpy(show.name,"Birthday");show.count=3;show.cues[0]={2,0,2};show.cues[1]={1,1,1};show.cues[2]={1,0,1};
  Q(studio::sequenceValid(*lib,show));Q(studio::sequenceSeconds(show)==4);Q(studio::valid(*lib));Q(studio::referenced(*lib,1));Q(studio::sequenceReferences(*lib,2,0));
  studio::ChannelMask fades;fades.set(1);fades.set(3);
  Q(render::sequenceFrame(*lib,show,50,fades)[1]==100);Q(render::sequenceFrame(*lib,show,150,fades)[1]==200);Q(render::sequenceFrame(*lib,show,350,fades)[3]==200);
  Q(render::sequenceFrame(*lib,show,550,fades)[1]==200); // Chase repeats beyond its own single loop.
  Q(render::sequenceFrame(*lib,show,1999,fades)[3]==200);Q(render::sequenceFrame(*lib,show,2000,fades)[3]==200);Q(render::sequenceFrame(*lib,show,2000,fades)[1]==0);
  Q(render::sequenceFrame(*lib,show,3000,fades)[1]==200);Q(render::sequenceFrame(*lib,show,4000,fades)==dmx::Frame{});Q(render::sequenceFrame(*lib,show,99999999,fades)==dmx::Frame{});
  render::Plan p;p.sequenceLibrary=lib.get();p.sequence.active=true;p.sequence.stamp=100;p.sequenceFades=fades;
  Q(render::calculate(p,3150)[1]==200);Q(render::calculate(p,4100)==dmx::Frame{});p.blackout=true;Q(render::calculate(p,3150)==dmx::Frame{});p.blackout=false;
  auto& clock=p.sequence;clock.tick(1150);clock.paused=true;Q(clock.time(5000)==1050);clock.tick(6000);clock.paused=false;Q(clock.time(7000)==2050);Q(clock.time(5999)==1050);
  studio::SequenceClock wrap;wrap.active=true;wrap.stamp=0xfffffff0;Q(wrap.time(10)==26);
  auto copy=show;copy.cues[0].seconds=0;Q(!studio::sequenceValid(*lib,copy));copy=show;copy.cues[0].target=8;Q(!studio::sequenceValid(*lib,copy));copy=show;copy.cues[0].kind=3;Q(!studio::sequenceValid(*lib,copy));copy=show;copy.count=17;Q(!studio::sequenceValid(*lib,copy));
  DynamicJsonDocument doc(16000);studio::writeSequence(doc.to<JsonObject>(),show);studio::Sequence decoded;Q(studio::readSequence(doc.as<JsonVariantConst>(),*lib,decoded));Q(decoded.count==3&&decoded.cues[0].seconds==2);doc["steps"][0]["seconds"]="2";Q(!studio::readSequence(doc.as<JsonVariantConst>(),*lib,decoded));
  lib->pads[0].kind=studio::PadKind::Sequence;Q(studio::padReady(*lib,lib->pads[0]));lib->pads[0].target=4;Q(!studio::padValid(lib->pads[0]));lib->pads[0].target=0;
  // Independent actions share one cue clock; unused channels clear on the next step.
  auto& green=lib->scenes[2];green.used=true;std::strcpy(green.name,"Green");green.mask.reset();green.mask.set(2);green.values[2]=85;
  auto& greenChase=lib->shows[1];greenChase=chase;greenChase.count=1;greenChase.steps[0]={2,0,100};
  auto layered=show;layered.cues[0].count=2;layered.cues[0].extra[0].kind=2;layered.cues[0].extra[0].target=1;
  Q(studio::sequenceValid(*lib,layered));auto combined=render::sequenceFrame(*lib,layered,150,fades);Q(combined[1]==200&&combined[2]==85&&combined[3]==0);Q(render::sequenceFrame(*lib,layered,550,fades)[2]==85);Q(render::sequenceFrame(*lib,layered,2000,fades)[2]==0);
  layered.cues[0].extra[0].target=0;Q(!studio::sequenceValid(*lib,layered));layered.cues[0].count=0;Q(!studio::sequenceValid(*lib,layered));layered.cues[0].count=5;Q(!studio::sequenceValid(*lib,layered));
  layered=show;layered.cues[0].count=2;layered.cues[0].extra[0].kind=1;layered.cues[0].extra[0].target=2;Q(studio::sequenceValid(*lib,layered));lib->sequences[1]=layered;Q(studio::sequenceReferences(*lib,1,2));
  studio::writeSequence(doc.to<JsonObject>(),layered);Q(studio::readSequence(doc.as<JsonVariantConst>(),*lib,decoded));Q(decoded.cues[0].count==2);doc["steps"][0]["actions"][1]["target"]=0;Q(!studio::readSequence(doc.as<JsonVariantConst>(),*lib,decoded));doc["steps"][0]["actions"].as<JsonArray>().clear();Q(!studio::readSequence(doc.as<JsonVariantConst>(),*lib,decoded));
  // Movements use the same generator and channel masks as Live, including a fine channel.
  lib->fixtures[1].used=true;std::strcpy(lib->fixtures[1].name,"Position fixture");lib->fixtures[1].profile=3;lib->fixtures[1].address=10;
  DynamicJsonDocument profileDoc(4096);Q(!deserializeJson(profileDoc,R"({"manufacturer":"Test","model":"Motor","mode":"2CH","reviewed":true,"channels":[{"name":"Pan","function":"pan","default":0,"fade":false,"position":{"min":0,"max":255,"fine":2}},{"name":"Fine","function":"generic","default":0,"fade":false}]})"));Q(fixtures::read(profileDoc.as<JsonVariantConst>(),lib->profiles[0]));
  auto& movement=lib->movements[0];movement.used=true;std::strcpy(movement.name,"Wave");movement.fixture=1;movement.count=1;movement.offsets[0]=0;movement.low=40;movement.high=120;movement.cycle=1000;
  layered=show;layered.cues[0].count=2;layered.cues[0].extra[0].kind=3;layered.cues[0].extra[0].target=0;Q(studio::sequenceValid(*lib,layered));auto motor=render::sequenceFrame(*lib,layered,250,fades);Q(unsigned(motor[10])*256+motor[11]==studio::movementPosition(movement,0,25000,true));Q(studio::sequenceReferences(*lib,3,0)==false);
  lib->sequences[1]=layered;Q(studio::sequenceReferences(*lib,3,0));studio::writeSequence(doc.to<JsonObject>(),layered);Q(studio::readSequence(doc.as<JsonVariantConst>(),*lib,decoded));
  // Schema-8 single-action Show files remain readable.
  Q(!deserializeJson(doc,R"({"name":"Old","steps":[{"kind":2,"target":0,"seconds":2}]})"));Q(studio::readSequence(doc.as<JsonVariantConst>(),*lib,decoded));Q(decoded.cues[0].count==1&&decoded.cues[0].description[0]==0);
  std::strcpy(decoded.cues[0].description,"Golden sparks");
  doc.clear();studio::writeSequence(doc.to<JsonObject>(),decoded);
  studio::Sequence named;Q(studio::readSequence(doc.as<JsonVariantConst>(),*lib,named));
  Q(std::strcmp(named.cues[0].description,"Golden sparks")==0&&named.cues[0].seconds==2);
  doc["steps"][0]["description"]="Invalid\nline";Q(!studio::readSequence(doc.as<JsonVariantConst>(),*lib,named));
  struct Output {std::string text;size_t limit=100000;size_t write(uint8_t c){if(text.size()>=limit)return 0;text+=char(c);return 1;}size_t write(const uint8_t* v,size_t n){size_t i=0;for(;i<n&&write(v[i]);++i){}return i;}size_t print(char c){return write(uint8_t(c));}size_t print(const char* v){return write(reinterpret_cast<const uint8_t*>(v),std::strlen(v));}} output;
  Q(studio::writeLibraryStream(output,*lib));JsonMemory input;input.text=output.text;auto restored=std::make_unique<studio::Library>();Q(studio::readLibraryStream(input,*restored,11));Q(restored->sequences[0].count==3&&studio::padReady(*restored,restored->pads[0]));
  output.text.clear();output.limit=50;Q(!studio::writeLibraryStream(output,*lib));
  auto snapshot=std::make_unique<backup::Snapshot>();snapshot->library=*lib;snapshot->plan.show=8;snapshot->plan.target=1798758000;snapshot->plan.duration=4;DynamicJsonDocument archive(98304);backup::write(archive.to<JsonObject>(),*snapshot);auto back=std::make_unique<backup::Snapshot>();Q(backup::read(archive.as<JsonObjectConst>(),*back));input.text.clear();serializeJson(archive,input.text);input.at=0;back.reset(new backup::Snapshot{});Q(backup::readStream(input,*back));Q(back->plan.show==8&&back->library.sequences[0].used);
  output.limit=98304;output.text.clear();DynamicJsonDocument metadata(32768);backup::writeParts(metadata.to<JsonObject>(),snapshot->network,snapshot->layout,*lib,snapshot->plan,false);Q(!metadata.overflowed());serializeJson(metadata,output.text);output.text.pop_back();Q(studio::writeLibraryStream(output,*lib,false));input.text=output.text;input.at=0;back.reset(new backup::Snapshot{});Q(backup::readStream(input,*back));Q(back->library.sequences[0].count==3);
  for(unsigned i=4;i<studio::sceneCount;++i)lib->scenes[i]=lib->scenes[0];lib->scenes[3]=green;lib->scenes[3].mask.reset();lib->scenes[3].mask.set(4);lib->scenes[3].values.fill(0);lib->scenes[3].values[4]=90;for(unsigned i=1;i<studio::showCount;++i){lib->shows[i]=chase;lib->shows[i].count=16;for(auto& step:lib->shows[i].steps)step={0,100,100};}for(auto& s:lib->sequences){s=show;s.count=16;for(auto& cue:s.cues){cue={2,0,3600};cue.count=4;cue.extra[0].kind=1;cue.extra[0].target=2;cue.extra[1].kind=3;cue.extra[1].target=0;cue.extra[2].kind=1;cue.extra[2].target=3;}}
  output.text.clear();output.limit=98304;Q(studio::writeLibraryStream(output,*lib));input.text=output.text;input.at=0;Q(studio::readLibraryStream(input,*restored,11));Q(restored->sequences[3].count==16&&studio::sequenceSeconds(restored->sequences[3])==57600&&restored->scenes[31].used);
  lib->shows[0].used=false;Q(!studio::valid(*lib));
#undef Q
}
