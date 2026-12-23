#pragma once
#include "controller.h"
#include "fixture_profiles.h"
#include "color_presets.h"
#include <array>
#include <string>
#include <bitset>

namespace studio {
constexpr size_t fixtureCount=8, sceneCount=32, showCount=8, stepCount=16;
constexpr size_t padCount=16, padColorCount=8;
enum class PadKind : uint8_t { Empty, Scene, Chase, Movement, Sequence, Fog, Trigger };
constexpr unsigned fogMinMs=100, fogMaxMs=60000;
constexpr unsigned triggerMaxDelayMs=10000;
constexpr uint8_t noSelector=255;
struct Pad {
  char name[25]{};
  PadKind kind=PadKind::Empty;
  uint8_t target=0, color=0, channelOffset=0;
  uint16_t fogMs=0; // Zero means hold. A nonzero value is the timer duration.
  uint8_t selectorOffset=noSelector, selectorValue=0;
  uint16_t triggerDelayMs=0;
};
struct Fixture { char name[25]{}; uint16_t address=1; uint8_t profile=0; bool used=false; };
using ChannelMask=std::bitset<513>;
inline ChannelMask allChannels() { ChannelMask m;m.set();m.reset(0);return m; }
struct LegacyScene { char name[25]{}; dmx::Frame values{}; bool used=false; };
struct Scene : LegacyScene { ChannelMask mask=allChannels(); };
struct Step { uint8_t scene=0; uint32_t fade=1000, hold=1000; };
struct Show { char name[25]{}; Step steps[stepCount]{}; uint8_t count=0; uint16_t loops=1; bool used=false; };
struct LegacyLibrary { Fixture fixtures[fixtureCount]{}; LegacyScene scenes[12]{}; Show shows[4]{}; };
constexpr unsigned movementCount=4, movementChannels=16;
struct Movement {
  char name[25]{}; bool used=false, reverse=false; uint8_t fixture=0, pattern=0, spread=100, low=87, high=127, count=0;
  uint32_t cycle=4000; std::array<uint8_t,movementChannels> offsets{},from{},to{}; uint16_t custom=0;
};
constexpr unsigned sequenceCount=4, cueCount=16, cueActionCount=4, cueDescriptionBytes=48;
struct CueAction { uint8_t kind=1,target=0; };
struct Cue { uint8_t kind,target;uint16_t seconds;uint8_t count=1;std::array<CueAction,cueActionCount-1> extra{};char description[cueDescriptionBytes+1]{};Cue(uint8_t k=1,uint8_t t=0,uint16_t d=60):kind(k),target(t),seconds(d){} };
struct Sequence { char name[25]{};std::array<Cue,cueCount> cues{};uint8_t count=0;bool used=false; };
struct SequenceClock {
  bool active=false,paused=false;uint8_t index=0;int pad=-1;uint32_t stamp=0,instance=0;uint64_t elapsed=0;
  uint64_t time(uint32_t now)const{const int32_t delta=int32_t(now-stamp);return elapsed+(active&&!paused&&delta>0?uint32_t(delta):0);}
  void tick(uint32_t now){if(int32_t(now-stamp)>=0){elapsed=time(now);stamp=now;}}
};
struct Library { std::array<Sequence,sequenceCount> sequences{}; std::array<Movement,movementCount> movements{}; Fixture fixtures[fixtureCount]{}; Scene scenes[sceneCount]{}; Show shows[showCount]{}; fixtures::Catalog profiles; colors::Presets presets=colors::defaults(); std::array<Pad,padCount> pads{}; };
inline dmx::Blackout blackoutPolicy(const Library& lib) {
  dmx::Blackout result;
  for(const auto& f:lib.fixtures)if(f.used){
    const unsigned size=fixtures::width(f.profile,lib.profiles);
    for(unsigned offset=0;offset<size;++offset){
      const auto c=fixtures::channel(f.profile,offset,lib.profiles);const unsigned address=f.address+offset;
      if(address>512)continue;
      if(c.position||c.blackout==-1)result.keep.set(address);
      else if(c.blackout>=0)result.values[address]=uint8_t(c.blackout);
      if(c.fine&&f.address+c.fine-1<=512)result.keep.set(f.address+c.fine-1);
    }
  }
  return result;
}
inline void migrateLegacy(Library& next,const LegacyLibrary& old) {
  std::copy_n(old.fixtures,fixtureCount,next.fixtures);std::copy_n(old.shows,4,next.shows);
  for(unsigned i=0;i<12;++i) { static_cast<LegacyScene&>(next.scenes[i])=old.scenes[i];next.scenes[i].mask=allChannels(); }
}
inline std::string maskHex(const ChannelMask& mask) {
  constexpr char digits[]="0123456789abcdef";std::string out;out.reserve(128);
  for(unsigned c=1;c<=512;c+=8) { unsigned byte=0;for(unsigned bit=0;bit<8;++bit)if(mask[c+bit])byte|=1u<<bit;out+=digits[byte>>4];out+=digits[byte&15]; }return out;
}
inline bool decodeMask(const std::string& text,ChannelMask& mask) {
  if(text.size()!=128)return false;
  ChannelMask next;
  auto digit=[](char c)->int{return c>='0'&&c<='9'?c-'0':c>='a'&&c<='f'?c-'a'+10:-1;};
  for(unsigned i=0;i<64;++i) { const int a=digit(text[i*2]),b=digit(text[i*2+1]);if(a<0||b<0)return false;const unsigned byte=unsigned(a*16+b);for(unsigned bit=0;bit<8;++bit)next[i*8+bit+1]=(byte&(1u<<bit))!=0; }
  mask=next;return true;
}
inline bool padValid(const Pad& pad) {
  if(pad.kind==PadKind::Trigger)
    return control::validLabel(pad.name)&&pad.color<padColorCount&&pad.target<fixtureCount&&pad.channelOffset<fixtures::maxChannels&&
      pad.triggerDelayMs<=triggerMaxDelayMs&&(pad.selectorOffset==noSelector||
       (pad.selectorOffset<fixtures::maxChannels&&pad.selectorOffset!=pad.channelOffset));
  if(pad.kind==PadKind::Fog)
    return control::validLabel(pad.name) && pad.color<padColorCount && pad.target<fixtureCount &&
      pad.channelOffset<fixtures::maxChannels && (!pad.fogMs||(pad.fogMs>=fogMinMs&&pad.fogMs<=fogMaxMs));
  return control::validLabel(pad.name) && pad.color<padColorCount &&
    (pad.kind==PadKind::Empty ? pad.target==0 : pad.kind==PadKind::Scene ? pad.target<sceneCount : pad.kind==PadKind::Chase ? pad.target<showCount : (pad.kind==PadKind::Movement ? pad.target<movementCount : pad.kind==PadKind::Sequence && pad.target<sequenceCount));
}
inline unsigned effectChannel(const Library& lib,const Pad& pad,PadKind kind,fixtures::Function function) {
  if(pad.kind!=kind||!padValid(pad))return 0;
  const auto& f=lib.fixtures[pad.target];
  if(!f.used||pad.channelOffset>=fixtures::width(f.profile,lib.profiles)||
     fixtures::channel(f.profile,pad.channelOffset,lib.profiles).function!=function)return 0;
  return f.address+pad.channelOffset;
}
inline unsigned fogChannel(const Library& lib,const Pad& pad) {
  return effectChannel(lib,pad,PadKind::Fog,fixtures::Function::Fog);
}
inline unsigned triggerChannel(const Library& lib,const Pad& pad) {
  return effectChannel(lib,pad,PadKind::Trigger,fixtures::Function::Trigger);
}
inline unsigned selectorChannel(const Library& lib,const Pad& pad) {
  if(pad.selectorOffset==noSelector||!triggerChannel(lib,pad))return 0;
  const auto& f=lib.fixtures[pad.target];
  if(pad.selectorOffset>=fixtures::width(f.profile,lib.profiles))return 0;
  const auto channel=fixtures::channel(f.profile,pad.selectorOffset,lib.profiles);
  if(channel.position||(channel.function!=fixtures::Function::Generic&&channel.function!=fixtures::Function::Control))return 0;
  for(unsigned i=0;i<fixtures::width(f.profile,lib.profiles);++i)
    if(fixtures::channel(f.profile,i,lib.profiles).fine==pad.selectorOffset+1u)return 0;
  return f.address+pad.selectorOffset;
}
inline bool padReady(const Library& lib,const Pad& pad) {
  if(pad.kind==PadKind::Trigger)
    return triggerChannel(lib,pad)!=0&&(pad.selectorOffset==noSelector||selectorChannel(lib,pad)!=0);
  if(pad.kind==PadKind::Fog)return fogChannel(lib,pad)!=0;
  return padValid(pad) && (pad.kind==PadKind::Scene ? lib.scenes[pad.target].used : pad.kind==PadKind::Chase ? lib.shows[pad.target].used : (pad.kind==PadKind::Movement ? lib.movements[pad.target].used : pad.kind==PadKind::Sequence && lib.sequences[pad.target].used));
}
inline void defaultPads(Library& lib) {
  lib.pads={};
  for(unsigned i=0;i<12;++i) if(lib.scenes[i].used) { auto& p=lib.pads[i];p.kind=PadKind::Scene;p.target=uint8_t(i);p.color=uint8_t(i%padColorCount); }
  for(unsigned i=0;i<4;++i) if(lib.shows[i].used) { auto& p=lib.pads[12+i];p.kind=PadKind::Chase;p.target=uint8_t(i);p.color=uint8_t((i+4)%padColorCount); }
}
inline void unlinkPads(Library& lib,PadKind kind,unsigned target) {
  for(auto& p:lib.pads) if(p.kind==kind && p.target==target) p=Pad{};
}
inline bool rgbwProfile(unsigned profile) { return profile==0 || profile==2; }
inline unsigned width(unsigned profile) { return profile==0?4:profile==1?23:profile==2?7:0; }
inline unsigned width(unsigned profile,const Library& lib) { return fixtures::width(profile,lib.profiles); }
inline unsigned rgbOffset(unsigned profile) { return profile==2?2:0; }
inline bool nameValid(const char* name) { return control::validLabel(name) && name[0]; }
inline bool patchValid(const Library& lib) {
  if(!fixtures::valid(lib.profiles)) return false;
  bool occupied[513]{};
  for (const auto& f:lib.fixtures) if (f.used) {
    const unsigned size=width(f.profile,lib);
    if (!nameValid(f.name) || !size || f.address<1 || unsigned(f.address)+size-1>512) return false;
    for (unsigned c=f.address;c<f.address+size;++c) { if (occupied[c]) return false; occupied[c]=true; }
  }
  return true;
}
// Custom profiles enter automation only after explicit review by the owner.
inline bool sceneValid(const Library& lib,const Scene& scene) {
  if (!nameValid(scene.name) || scene.values[0] || scene.mask[0]) return false;
  bool permitted[513]{};
  for (const auto& f:lib.fixtures) if (f.used && fixtures::automated(f.profile,lib.profiles) && f.address>=1 && unsigned(f.address)+width(f.profile,lib)-1<=512)
    for (unsigned c=f.address;c<f.address+width(f.profile,lib);++c) permitted[c]=fixtures::channel(f.profile,c-f.address,lib.profiles).function!=fixtures::Function::Trigger;
  const bool legacyFull=scene.mask==allChannels();
  for (size_t c=1;c<=512;++c) {
    if(scene.values[c] && (!scene.mask[c] || !permitted[c]))return false;
    if(!legacyFull && scene.mask[c] && !permitted[c])return false;
  }
  return true;
}
inline bool showValid(const Library& lib,const Show& show) {
  if (!nameValid(show.name) || show.count<1 || show.count>stepCount || show.loops>999) return false;
  for (size_t i=0;i<show.count;++i) {
    const auto& s=show.steps[i];
    if (s.scene>=sceneCount || !lib.scenes[s.scene].used || s.fade>600000 || s.hold<50 || s.hold>600000) return false;
    if(i && lib.scenes[s.scene].mask!=lib.scenes[show.steps[0].scene].mask)return false;
  }
  return true;
}
inline uint32_t sequenceSeconds(const Sequence& s){uint32_t total=0;for(unsigned i=0;i<s.count&&i<cueCount;++i)total+=s.cues[i].seconds;return total;}
inline CueAction cueAction(const Cue& c,unsigned i){if(i)return c.extra[i-1];CueAction a;a.kind=c.kind;a.target=c.target;return a;}
inline bool sequenceValid(const Library& lib,const Sequence& s);
inline bool sequenceReferences(const Library& lib,unsigned kind,unsigned target){for(const auto& s:lib.sequences)if(s.used)for(unsigned i=0;i<s.count;++i)for(unsigned j=0;j<s.cues[i].count;++j){const auto a=cueAction(s.cues[i],j);if(a.kind==kind&&a.target==target)return true;}return false;}
// Capability metadata is cached once when a profile is read, never parsed during playback.
inline ChannelMask positionChannels(const Library& lib,unsigned fixture) {
  ChannelMask mask;if(fixture>=fixtureCount)return mask;
  const auto& f=lib.fixtures[fixture];if(!f.used||!fixtures::automated(f.profile,lib.profiles))return mask;
  for(unsigned c=0;c<width(f.profile,lib);++c)if(fixtures::channel(f.profile,c,lib.profiles).position)mask.set(c+1);
  return mask;
}
inline unsigned movementLow(const Movement& m,unsigned i){return (m.custom&(1u<<i))?m.from[i]:m.low;}
inline unsigned movementHigh(const Movement& m,unsigned i){return (m.custom&(1u<<i))?m.to[i]:m.high;}
inline bool movementValid(const Library& lib,const Movement& m) {
  if(!nameValid(m.name)||m.fixture>=fixtureCount||!m.count||m.count>movementChannels||m.pattern>2||m.spread>100||m.cycle<500||m.cycle>120000||(m.count<16&&(m.custom>>m.count)))return false;
  const auto allowed=positionChannels(lib,m.fixture);ChannelMask seen;
  for(unsigned i=0;i<m.count;++i){const unsigned c=unsigned(m.offsets[i])+1;if(c>32||!allowed[c]||seen[c])return false;seen.set(c);
    const auto channel=fixtures::channel(lib.fixtures[m.fixture].profile,c-1,lib.profiles);
    if(movementLow(m,i)<channel.minimum||movementLow(m,i)>channel.maximum||movementHigh(m,i)<channel.minimum||movementHigh(m,i)>channel.maximum)return false;
  }
  return true;
}
inline ChannelMask movementMask(const Library& lib,const Movement& m) {
  ChannelMask out;const auto& f=lib.fixtures[m.fixture];
  for(unsigned i=0;i<m.count;++i){out.set(f.address+m.offsets[i]);const auto c=fixtures::channel(f.profile,m.offsets[i],lib.profiles);if(c.fine)out.set(f.address+c.fine-1);}return out;
}
inline ChannelMask cueMask(const Library& lib,const CueAction& a){
  if(a.kind==1)return a.target<sceneCount&&lib.scenes[a.target].used?lib.scenes[a.target].mask:ChannelMask{};
  if(a.kind==2)return a.target<showCount&&lib.shows[a.target].used&&lib.shows[a.target].count?lib.scenes[lib.shows[a.target].steps[0].scene].mask:ChannelMask{};
  return a.kind==3&&a.target<movementCount&&lib.movements[a.target].used?movementMask(lib,lib.movements[a.target]):ChannelMask{};
}
inline bool sequenceValid(const Library& lib,const Sequence& s){
  if(!s.used||!nameValid(s.name)||!s.count||s.count>cueCount)return false;
  for(unsigned i=0;i<s.count;++i){const auto& c=s.cues[i];if(c.seconds<1||c.seconds>3600||!c.count||c.count>cueActionCount)return false;ChannelMask occupied;
    for(unsigned j=0;j<c.count;++j){const auto a=cueAction(c,j);
      if(a.kind==1){if(a.target>=sceneCount||!lib.scenes[a.target].used||!sceneValid(lib,lib.scenes[a.target]))return false;}
      else if(a.kind==2){if(a.target>=showCount||!lib.shows[a.target].used||!showValid(lib,lib.shows[a.target]))return false;}
      else if(a.kind==3){if(a.target>=movementCount||!lib.movements[a.target].used||!movementValid(lib,lib.movements[a.target]))return false;}else return false;
      const auto mask=cueMask(lib,a);if(mask.none()||(occupied&mask).any())return false;occupied|=mask;
    }
  }return true;
}
inline bool sequencesValid(const Library& lib){for(const auto& s:lib.sequences)if(s.used&&!sequenceValid(lib,s))return false;return true;}
// All selected color components change atomically; movement/effects are untouched.
inline bool fixtureColor(const Library& lib,control::Engine& e,unsigned index,unsigned group,const std::array<uint8_t,4>& values,unsigned components=15) {
  if(!components||components>15||e.mode!=control::Mode::Manual||index>=fixtureCount||!lib.fixtures[index].used)return false;
  const auto& f=lib.fixtures[index];bool found=false;
  for(unsigned c=0;c<width(f.profile,lib);++c){const auto ch=fixtures::channel(f.profile,c,lib.profiles);if(ch.group&&(!group||group==ch.group))found=true;}
  if(!found)return false;
  for(unsigned c=0;c<width(f.profile,lib);++c){const auto ch=fixtures::channel(f.profile,c,lib.profiles);if(ch.group&&(!group||group==ch.group)&&(components&(1u<<(unsigned(ch.function)-unsigned(fixtures::Function::Red)))))e.manual[f.address+c]=values[unsigned(ch.function)-unsigned(fixtures::Function::Red)];}
  ++e.revision;return true;
}
inline bool valid(const Library& lib) {
  if (!patchValid(lib) || !colors::valid(lib.presets)) return false;
  for(const auto& s:lib.sequences)if(s.used&&!sequenceValid(lib,s))return false;
  for(const auto& m:lib.movements)if(m.used&&!movementValid(lib,m))return false;
  for (const auto& pad:lib.pads) if(!padValid(pad)) return false;
  for (const auto& scene:lib.scenes) if (scene.used && !sceneValid(lib,scene)) return false;
  for (const auto& show:lib.shows) if (show.used && !showValid(lib,show)) return false;
  return true;
}
inline bool anyScenes(const Library& lib) { for (const auto& s:lib.scenes) if (s.used) return true; return false; }
inline void convertFrame(dmx::Frame& frame,unsigned address,unsigned oldProfile,unsigned nextProfile) {
  if (oldProfile==nextProfile) return;
  uint8_t values[7]{}; std::copy_n(frame.begin()+address,width(oldProfile),values);
  std::fill_n(frame.begin()+address,std::max(width(oldProfile),width(nextProfile)),0);
  if (nextProfile==2) { frame[address]=255; std::copy_n(values,4,frame.begin()+address+2); }
  else for (unsigned i=0;i<4;++i) frame[address+i]=uint8_t((uint16_t(values[i+2])*values[0]+127)/255);
}
inline bool convertMode(Library& lib,unsigned index,unsigned profile) {
  if (index>=fixtureCount || !lib.fixtures[index].used || !rgbwProfile(profile) || !rgbwProfile(lib.fixtures[index].profile)) return false;
  auto& f=lib.fixtures[index]; const auto old=f.profile;
  if (old==profile) return true;
  for(const auto& scene:lib.scenes)if(scene.used && scene.mask!=allChannels())
    for(unsigned c=0;c<width(old);++c)if(scene.mask[f.address+c])return false;
  if (old==2) for (const auto& scene:lib.scenes) if (scene.used && (scene.values[f.address+1] || scene.values[f.address+6]>4)) return false;
  f.profile=uint8_t(profile);
  if (!patchValid(lib)) { f.profile=old; return false; }
  for (auto& scene:lib.scenes) if (scene.used && scene.mask==allChannels()) convertFrame(scene.values,f.address,old,profile);
  return true;
}
inline std::string patchKey(const Library& lib) {
  std::string key;
  for (const auto& f:lib.fixtures) if (f.used) { key+=std::to_string(f.profile)+":"+std::to_string(f.address)+";"; if(f.profile>=fixtures::firstCustom && f.profile<=fixtures::lastCustom) { uint32_t hash=2166136261u; for(unsigned char c:lib.profiles[f.profile-3].definition) hash=(hash^c)*16777619u; key+=std::to_string(hash)+";"; } }
  return key;
}
inline bool fadeChannel(const Library& lib,unsigned channel) {
  for(const auto& f:lib.fixtures) if(f.used && channel>=f.address && channel<f.address+width(f.profile,lib)) return fixtures::channel(f.profile,channel-f.address,lib.profiles).fade;
  return false;
}
// Readdress/remove a fixture without losing scenes. Reject adding a footprint
// over scene data that is outside the old fixture; migrate from a copy to handle overlaps.
inline bool repatch(Library& lib,unsigned index,const Fixture& next) {
  if(index>=fixtureCount) return false;
  const auto old=lib.fixtures[index];
  for(const auto& m:lib.movements)if(m.used&&m.fixture==index&&(!next.used||next.profile!=old.profile))return false;
  if(old.used && next.used && old.profile!=next.profile && anyScenes(lib)) return false;
  lib.fixtures[index]=next;
  if(!patchValid(lib)) { lib.fixtures[index]=old; return false; }
  if(!next.used||next.profile!=old.profile){
    unlinkPads(lib,PadKind::Fog,index);
    unlinkPads(lib,PadKind::Trigger,index);
  }
  for(auto& scene:lib.scenes) if(scene.used) {
    const auto original=scene.values;
    const auto originalMask=scene.mask;
    if(old.used) std::fill_n(scene.values.begin()+old.address,width(old.profile,lib),0);
    if(old.used && originalMask!=allChannels())for(unsigned c=0;c<width(old.profile,lib);++c)scene.mask.reset(old.address+c);
    if(next.used) { std::fill_n(scene.values.begin()+next.address,width(next.profile,lib),0); if(old.used && old.profile==next.profile) std::copy_n(original.begin()+old.address,width(old.profile,lib),scene.values.begin()+next.address); }
    if(next.used && old.used && old.profile==next.profile && originalMask!=allChannels())for(unsigned c=0;c<width(old.profile,lib);++c)scene.mask[next.address+c]=originalMask[old.address+c];
  }
  return true;
}
inline bool referenced(const Library& lib,unsigned scene) {
  if(sequenceReferences(lib,1,scene))return true;
  for (const auto& s:lib.shows) if (s.used) for (size_t i=0;i<s.count;++i) if (s.steps[i].scene==scene) return true;
  return false;
}
// Validate the whole selection before mutating any slot or pad assignment.
inline bool deleteSelection(Library& lib,PadKind kind,const std::bitset<sceneCount>& selected) {
  const unsigned count=kind==PadKind::Scene?sceneCount:kind==PadKind::Chase?showCount:kind==PadKind::Sequence?sequenceCount:0;
  if(selected.none()||!count)return false;
  for(unsigned i=0;i<sceneCount;++i)if(selected[i]){
    if(i>=count)return false;
    if(kind==PadKind::Scene&&(!lib.scenes[i].used||referenced(lib,i)))return false;
    if(kind==PadKind::Chase&&(!lib.shows[i].used||sequenceReferences(lib,2,i)))return false;
    if(kind==PadKind::Sequence&&!lib.sequences[i].used)return false;
  }
  for(unsigned i=0;i<count;++i)if(selected[i]){
    if(kind==PadKind::Scene)lib.scenes[i]=Scene{};
    else if(kind==PadKind::Chase)lib.shows[i]=Show{};
    else lib.sequences[i]=Sequence{};
    unlinkPads(lib,kind,i);
  }
  return true;
}
inline bool duplicateSelection(Library& lib,PadKind kind,const std::bitset<sceneCount>& selected,std::bitset<sceneCount>& created) {
  const unsigned count=kind==PadKind::Scene?sceneCount:kind==PadKind::Chase?showCount:kind==PadKind::Sequence?sequenceCount:0;
  if(selected.none()||!count)return false;
  std::bitset<sceneCount> free;
  for(unsigned i=0;i<sceneCount;++i){
    if(i>=count){if(selected[i])return false;continue;}
    const bool used=kind==PadKind::Scene?lib.scenes[i].used:kind==PadKind::Chase?lib.shows[i].used:lib.sequences[i].used;
    if(selected[i]&&!used)return false;
    if(!used)free.set(i);
  }
  if(free.count()<selected.count())return false;
  std::bitset<sceneCount> destinations;unsigned dest=0;
  for(unsigned source=0;source<count;++source)if(selected[source]){
    while(!free[dest])++dest;
    char* name=nullptr;
    if(kind==PadKind::Scene){lib.scenes[dest]=lib.scenes[source];name=lib.scenes[dest].name;}
    else if(kind==PadKind::Chase){lib.shows[dest]=lib.shows[source];name=lib.shows[dest].name;}
    else {lib.sequences[dest]=lib.sequences[source];name=lib.sequences[dest].name;}
    // Keep the copied name within 24 bytes without splitting a UTF-8 character.
    size_t length=std::min(size_t(19),std::strlen(name));
    while(length&&(static_cast<unsigned char>(name[length])&0xc0)==0x80)--length;
    std::strcpy(name+length," copy");destinations.set(dest++);
  }
  created=destinations;return true;
}
class Player {
 public:
  bool running=false, paused=false, finished=false;
  uint8_t show=0, step=0;
  uint16_t speed=100;
  uint32_t loop=0;
  uint64_t elapsed=0;
  dmx::Frame frame{}, origin{};
  uint32_t last=0;
  ChannelMask fades;uint64_t duration=0;
  void stop() { running=paused=finished=false; frame.fill(0); elapsed=0; step=0; loop=0; }
  bool start(const Library& lib,unsigned index,const dmx::Frame& from,uint32_t now) {
    if (index>=showCount || !lib.shows[index].used || !showValid(lib,lib.shows[index]) || lib.scenes[lib.shows[index].steps[0].scene].mask.none()) return false;
    stop(); show=uint8_t(index); origin=from; origin[0]=0; frame=origin; last=now; running=true;duration=0;for(unsigned i=0;i<lib.shows[index].count;++i)duration+=uint64_t(lib.shows[index].steps[i].fade+lib.shows[index].steps[i].hold)*100;
    fades.reset();for(unsigned c=1;c<=512;++c)if(fadeChannel(lib,c))fades.set(c);
    update(lib,now); return true;
  }
  void update(const Library& lib,uint32_t now) {
    // HTTP actions can stamp a later time than the enclosing loop snapshot.
    // Ignore stale snapshots instead of interpreting them as a millis wrap.
    if (int32_t(now-last)<0) return;
    const uint32_t delta=now-last; last=now;
    if (!running || paused) return;
    elapsed+=uint64_t(delta)*speed; // hundredths of a millisecond: no speed rounding drift
    const auto& s=lib.shows[show];
    if (!duration) { stop(); return; }
    if (s.loops && elapsed>=duration*s.loops) {
      running=false; finished=true; step=s.count-1; loop=s.loops;
      frame=lib.scenes[s.steps[step].scene].values; return;
    }
    loop=uint32_t(elapsed/duration); uint64_t position=elapsed%duration;
    step=0;
    while (step+1<s.count && position>=uint64_t(s.steps[step].fade+s.steps[step].hold)*100) {
      position-=uint64_t(s.steps[step].fade+s.steps[step].hold)*100; ++step;
    }
    const auto& target=lib.scenes[s.steps[step].scene].values;
    const auto& from=step?lib.scenes[s.steps[step-1].scene].values:loop?lib.scenes[s.steps[s.count-1].scene].values:origin;
    const uint64_t fade=uint64_t(s.steps[step].fade)*100;
    if (!fade || position>=fade) frame=target;
    else for (size_t c=1;c<=512;++c) frame[c]=fades[c]?uint8_t((uint64_t(from[c])*(fade-position)+uint64_t(target[c])*position+fade/2)/fade):from[c];
    frame[0]=0;
  }
};
}
