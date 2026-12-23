#include "studio.h"
#include "studio_library_json.h"
#include "studio_library_stream.h"
#include "studio_catalog_json.h"
#include "fixture_examples.h"
#include "generated_fixture_examples.h"
#include "show_package.h"
#include "live_pads.h"
#include "trigger_pad.h"
#include "dmx.h"
#include "tempo_persistence.h"
#include "color_scene.h"
#include "ux_commands.h"
#include "control.h"
#include "scheduler.h"
#include "realtime.h"
#include <LittleFS.h>
#include <Arduino.h>
#include <memory>
#include <functional>

namespace {
studio::Library store;
studio::Player player;
studio::LayerMixer mixer;
studio::FogPads fog;
studio::TriggerPad trigger;
studio::ChannelMask triggerChannels;
studio::SequenceClock sequence;studio::ChannelMask sequenceFades;uint32_t sequenceGeneration=0x80000000u;
unsigned selected=0;
int activePad=-1;
bool dirty=false, disk=false;
bool tempoDirty=false;
unsigned lastBpm=120;
uint32_t tempoChangedAt=0,tempoWriteAt=0;
uint32_t savedAt=0, revision=0;
constexpr uint32_t magic=0x53545502;
uint32_t legacyChecksum(const studio::LegacyLibrary& value) {
  uint32_t hash=2166136261u; const auto* bytes=reinterpret_cast<const uint8_t*>(&value);
  for(size_t i=0;i<sizeof(value);++i) hash=(hash^bytes[i])*16777619u;
  return hash;
}
bool writeLibraryFile(const studio::Library& value) {
  if(!studio::valid(value)) return false;
  auto file=LittleFS.open("/studio.tmp","w");if(!file)return false;
  const bool ok=studio::writeLibraryStream(file,value);file.flush();file.close();return ok&&LittleFS.rename("/studio.tmp","/studio.bin");
}
void queueTempoSave() {
  tempoDirty=true;
  tempoChangedAt=millis();
}
void loadTempo() {
  auto file=LittleFS.open("/tempo.json","r");
  if(!file||file.size()>2048)return;
  StaticJsonDocument<2048> doc;
  if(deserializeJson(doc,file))return;
  const auto saved=studio::readTempoSettings(doc.as<JsonObjectConst>(),store);
  mixer.tempoRate=saved.rate;mixer.tempoBpm=saved.bpm;lastBpm=saved.lastBpm;
  mixer.chaseBeats=saved.chases;mixer.movementBeats=saved.movements;
}
void saveTempoIfDue(uint32_t now) {
  if(!disk||!tempoDirty||uint32_t(now-tempoChangedAt)<1500||(tempoWriteAt&&uint32_t(now-tempoWriteAt)<5000))return;
  tempoWriteAt=now;
  studio::TempoSettings value;
  value.rate=mixer.tempoRate;value.bpm=mixer.tempoBpm;value.lastBpm=lastBpm;
  value.chases=mixer.chaseBeats;value.movements=mixer.movementBeats;
  StaticJsonDocument<2048> doc;
  studio::writeTempoSettings(doc.to<JsonObject>(),store,value);
  if(doc.overflowed())return;
  auto file=LittleFS.open("/tempo.tmp","w");
  if(!file)return;
  const bool written=serializeJson(doc,file)==measureJson(doc);
  file.flush();file.close();
  if(written&&LittleFS.rename("/tempo.tmp","/tempo.json"))tempoDirty=false;
}
void syncPatch() {
  auto& e=control::engine(); e.masterChannels.fill(false);
  e.blackoutPolicy=studio::blackoutPolicy(store);
  triggerChannels.reset();
  for(const auto& fixture:store.fixtures)if(fixture.used)
    for(unsigned offset=0;offset<studio::width(fixture.profile,store);++offset)
      if(fixtures::channel(fixture.profile,offset,store.profiles).function==fixtures::Function::Trigger)
        triggerChannels.set(fixture.address+offset);
  if (!store.fixtures[selected].used || !studio::rgbwProfile(store.fixtures[selected].profile)) {
    selected=0; for(unsigned i=0;i<studio::fixtureCount;++i) if(store.fixtures[i].used && studio::rgbwProfile(store.fixtures[i].profile)) { selected=i;break; }
  }
  e.sevenAddresses.fill(0); size_t seven=0;
  for (const auto& f:store.fixtures) if (f.used && studio::rgbwProfile(f.profile)) {
    if (f.profile==2) { e.masterChannels[f.address]=true; e.sevenAddresses[seven++]=f.address; }
    else for (unsigned c=f.address;c<f.address+4u;++c) e.masterChannels[c]=true;
  }
  const auto& active=store.fixtures[selected];
  for(const auto& f:store.fixtures) if(f.used && f.profile>=3) {
    bool dimmer=false; for(unsigned c=0;c<studio::width(f.profile,store);++c) dimmer|=fixtures::channel(f.profile,c,store.profiles).function==fixtures::Function::Dimmer;
    for(unsigned c=0;c<studio::width(f.profile,store);++c) { const auto function=fixtures::channel(f.profile,c,store.profiles).function; if(function==fixtures::Function::Dimmer || (!dimmer && fixtures::intensity(function))) e.masterChannels[f.address+c]=true; }
  }
  e.address=active.used?active.address:1; e.rgbOffset=studio::rgbOffset(active.profile); e.fixtureWidth=active.used && studio::rgbwProfile(active.profile)?studio::width(active.profile,store):0; ++e.revision;
}
void changed() { trigger.cancel();dirty=true; ++revision; }
bool save() {
  if (!dirty) return true;
  const auto now=millis(); if (!disk || (savedAt && uint32_t(now-savedAt)<10000)) return false;
  const bool ok=writeLibraryFile(store);
  if (ok) { dirty=false; savedAt=now; queueTempoSave(); } return ok;
}
bool idle() { return control::engine().mode!=control::Mode::Playback && !scheduler::locked() && !fog.activeMask(millis()) && !trigger.pulse.active(millis()); }
bool effectsAllowed() {
  const auto& e=control::engine();
  return !e.blackout&&!sequence.active&&!scheduler::locked()&&
    (e.mode==control::Mode::Manual||e.mode==control::Mode::Playback);
}
}
namespace studio {
bool restoreLibrary(const Library& value) {
  if(!writeLibraryFile(value))return false;
  // A restored library may reuse slot numbers for unrelated effects.
  if(LittleFS.exists("/tempo.json"))LittleFS.remove("/tempo.json");
  return true;
}
void begin() {
  // store already has static default initialization. Avoid a whole-library
  // stack temporary: the Arduino loop task has an 8 KiB stack.
  auto& f=store.fixtures[0]; f.used=true; std::strcpy(f.name,"Ayra Q-Par 6");
  disk=LittleFS.begin(false);
  if (disk) {
    auto file=LittleFS.open("/studio.bin","r");
    // Only a genuinely new/reset library receives examples. A saved empty library stays empty.
    if(!file&&loadExampleProfiles(store,fixtureexamples::profiles)){f.profile=3;seedEuroliteProfile(store);}
    std::unique_ptr<Library> next(new Library{});
    if(file && file.peek()!='{' && file.size()==sizeof(LegacyLibrary)+8) {
      uint32_t header[2]{}; auto legacy=std::unique_ptr<LegacyLibrary>(new LegacyLibrary{});
      if(file.read(reinterpret_cast<uint8_t*>(header),8)==8 && file.read(reinterpret_cast<uint8_t*>(legacy.get()),sizeof(LegacyLibrary))==sizeof(LegacyLibrary) && header[0]==magic && header[1]==legacyChecksum(*legacy)) {
        migrateLegacy(*next,*legacy); defaultPads(*next);if(seedEuroliteProfile(*next)&&valid(*next)) store=*next;
      }
    } else if(file && file.size()<=98304) {
      unsigned schema=0;{StaticJsonDocument<128> doc,filter;filter["schema"]=true;if(!deserializeJson(doc,file,DeserializationOption::Filter(filter)))schema=doc["schema"]|0;}
      if(schema>=2&&schema<=11&&readLibraryStream(file,*next,schema))store=std::move(*next);
    }
    file.close();
    loadTempo();
  }
  mixer.clear();player=Player{}; syncPatch();
}
const Library& library() { return store; }
bool triggerReserved(unsigned channel) {
  return triggerChannels.test(channel);
}
std::string profiles(const char* builtins) {
  std::string out=builtins; if(out.empty() || out.back()!=']') return "[]"; out.pop_back();
  for(const auto& p:store.profiles) out+=","+(p.definition.empty()?std::string("null"):p.definition);
  return out+"]";
}
void cancel() { sequence.active=false;sequence.paused=false;mixer.clear();fog={};trigger.cancel();activePad=-1;player.stop(); control::engine().playback.fill(0); }
void disconnectEffects(int owner) { fog.disconnect(owner);trigger.disconnect(owner); }
std::string effectCommand(const std::string& json,int owner,uint32_t now) {
  StaticJsonDocument<320> doc;
  if(json.size()>128||deserializeJson(doc,json,DeserializationOption::NestingLimit(2)))return {};
  const auto root=doc.as<JsonObjectConst>();
  unsigned index=0;
  if(!integer(root["index"],padCount-1,index))return {};
  const auto& pad=store.pads[index];
  if(root["trigger"].is<const char*>()){
    const std::string action=root["trigger"]|"";
    if(action=="disarm"){trigger.disconnect(owner);return {};}
    unsigned expected=0,token=0;
    const auto rejected="{\"triggerRejected\":"+std::to_string(index)+"}";
    if(!effectsAllowed()||!realtime::stats().ready||dmx::stats().failed||pad.kind!=PadKind::Trigger||
       !padReady(store,pad)||!integer(root["revision"],0xffffffffu,expected)||expected!=revision)
      return action=="keep" ? std::string{} : rejected;
    const auto address=triggerChannel(store,pad);
    if(action=="arm"){
      token=trigger.arm(owner,index,address,now);
      if(!token)return rejected;
      return "{\"triggerArmed\":"+std::to_string(index)+",\"token\":"+std::to_string(token)+"}";
    }
    if(!integer(root["token"],0xffffffffu,token))return rejected;
    if(action=="keep"){trigger.keep(owner,index,token,now);return {};}
    if(action=="fire"&&trigger.fire(owner,index,token,address,now,selectorChannel(store,pad),pad.selectorValue,pad.triggerDelayMs))
      return "{\"triggerSent\":"+std::to_string(index)+"}";
    return rejected;
  }
  const std::string action=root["fog"]|"";
  if(action=="stop"){fog.pulses[index]={};return {};}
  if(action=="keep"){
    if(effectsAllowed())fog.renew(index,owner,now);
    return {};
  }
  if(action!="start")return {};
  unsigned expected=0;
  if(effectsAllowed()&&realtime::stats().ready&&integer(root["revision"],0xffffffffu,expected)&&
     expected==revision&&fog.start(index,fogChannel(store,pad),pad.fogMs,owner,now))return {};
  return "{\"fogRejected\":"+std::to_string(index)+"}";
}
bool color(unsigned index,unsigned group,unsigned expected,const std::array<uint8_t,4>& values,unsigned components) { return expected==revision && !scheduler::locked() && fixtureColor(store,control::engine(),index,group,values,components); }
bool saved() { return !dirty && disk; }
bool sequenceStart(unsigned index,int pad,bool scheduled,uint32_t now){
  if(index>=sequenceCount||!sequenceValid(store,store.sequences[index]))return false;
  if(!scheduled&&(scheduler::locked()||(control::engine().mode!=control::Mode::Manual&&control::engine().mode!=control::Mode::Playback)))return false;
  cancel();sequence={};sequence.active=true;sequence.index=uint8_t(index);sequence.pad=pad;sequence.stamp=now;sequence.instance=++sequenceGeneration;
  sequenceFades.reset();for(unsigned c=1;c<=512;++c)if(fadeChannel(store,c))sequenceFades.set(c);
  auto& e=control::engine();e.setMode(scheduled?control::Mode::Scheduled:control::Mode::Playback,now);e.playback=render::sequenceFrame(store,store.sequences[index],0,sequenceFades);return true;
}
bool timedStart(unsigned index,uint32_t now) {
  if(index>=showCount)return saved()&&sequenceStart(index-showCount,-1,true,now);
  dmx::Frame black{};
  if (!saved() || !player.start(store,index,black,now)) return false;
  player.speed=100;
  auto& e=control::engine(); e.setMode(control::Mode::Scheduled,now); e.playback=player.frame; return true;
}
void update(uint32_t now) {
  if(effectsAllowed()){fog.update(now);trigger.update(now);}
  else {fog={};trigger.cancel();}
  saveTempoIfDue(now);
  if(sequence.active){sequence.tick(now);auto& e=control::engine();if(e.mode!=control::Mode::Playback&&e.mode!=control::Mode::Scheduled){sequence.active=false;return;}
    if(sequence.elapsed>=uint64_t(sequenceSeconds(store.sequences[sequence.index]))*1000){sequence.active=false;if(e.mode==control::Mode::Playback){e.setMode(control::Mode::Manual,now);e.manual.fill(0);}}
    e.playback=render::sequenceFrame(store,store.sequences[sequence.index],sequence.elapsed,sequenceFades);return;}

  if(mixer.active()) {mixer.update(store,control::engine(),now);return;}
  if (control::engine().mode!=control::Mode::Playback && control::engine().mode!=control::Mode::Scheduled) return;
  player.update(store,now); control::engine().playback=player.frame;
}
void prepare(render::Plan& plan) {
  const auto& e=control::engine();plan=render::Plan{};plan.blackout=e.blackout;plan.blackoutPolicy=e.blackoutPolicy;
  for(const auto& pad:store.pads)if(const auto channel=fogChannel(store,pad))plan.effectChannels.set(channel);
  plan.effectChannels|=triggerChannels;
  if(effectsAllowed()){
    plan.fogPulses=fog.pulses;
    if(trigger.pulse.channel&&!dmx::stats().failed)plan.triggerPulse=trigger.pulse;
  }
  plan.base=e.sourceOutput(millis());plan.deadline=scheduler::deadline();
  if(e.mode==control::Mode::Automatic){plan.automatic=true;plan.address=e.address;plan.width=e.fixtureWidth;plan.rgbOffset=e.rgbOffset;plan.master=e.master;plan.start=e.programSince;plan.speed=e.stepMs;return;}
  if(sequence.active){plan.base.fill(0);plan.sequenceLibrary=&store;plan.sequence=sequence;plan.sequenceFades=sequenceFades;return;}
  if(mixer.active()&&e.mode==control::Mode::Playback){plan.base=mixer.base;
    for(const auto& l:mixer.layers)if(l.used){
      if(!l.chase&&!l.movement){const auto& values=l.color?l.player.frame:store.scenes[l.target].values;for(unsigned c=1;c<=512;++c)if(l.mask[c])plan.base[c]=values[c];continue;}
      auto& out=plan.layers[plan.count++];
      if(l.chase){render::chase(out,store,l.player);continue;}
      out.movement=true;out.motion=l.motion;out.mask=l.mask;out.elapsed=l.player.elapsed;out.stamp=l.player.last;out.speed=l.player.speed;out.paused=l.player.paused;
      out.preview=l.preview;out.expires=l.started+10000;const auto& fixture=store.fixtures[l.motion.fixture];
      for(unsigned i=0;i<l.motion.count;++i){auto& a=out.axes[i];const auto c=fixtures::channel(fixture.profile,l.motion.offsets[i],store.profiles);a.channel=fixture.address+l.motion.offsets[i];a.fine=c.fine?fixture.address+c.fine-1:0;a.origin=a.fine?unsigned(l.player.origin[a.channel])*256+l.player.origin[a.fine]:l.player.origin[a.channel];a.minimum=c.minimum;a.maximum=c.maximum;}
    }
  }else if((e.mode==control::Mode::Scheduled||e.mode==control::Mode::Playback)&&(player.running||player.finished)&&store.shows[player.show].used){plan.base.fill(0);plan.count=1;render::chase(plan.layers[0],store,player);}
}
bool address(unsigned next) {
  if(!idle() || !control::engine().fixtureWidth || next<1 || next>512 || !realtime::retire()) return false;
  auto f=store.fixtures[selected]; f.address=uint16_t(next);
  const auto old=store.fixtures[selected];
  if(!repatch(store,selected,f)) return false;
  auto& e=control::engine(); const auto original=e.manual;
  std::fill_n(e.manual.begin()+old.address,width(old.profile,store),0);
  std::copy_n(original.begin()+old.address,width(old.profile,store),e.manual.begin()+next);
  e.setBlackout(true); syncPatch(); changed(); return true;
}
std::string status() {
  if(sequence.active)update(millis());
  mixer.update(store,control::engine(),millis());
  DynamicJsonDocument doc(4096);auto o=doc.to<JsonObject>();
  const int lead=mixer.leading();activePad=lead>=0?mixer.layers[lead].pad:-1;
  const Player* show=&player;
  if(lead>=0) { for(const auto& l:mixer.layers)if(l.used&&(l.chase||l.movement)){show=&l.player;break;} }
  o["activePad"]=activePad;o["revision"]=revision;o["dirty"]=dirty;o["selected"]=selected;o["profile"]=store.fixtures[selected].profile;
  o["replacedPads"]=mixer.recentReplacements(millis());
  o["fogPads"]=effectsAllowed()?fog.activeMask(millis()):0;
  o["triggerArmedPad"]=effectsAllowed()?trigger.armedPad(millis()):-1;
  auto tempo=o.createNestedObject("tempo");tempo["rate"]=mixer.tempoRate;tempo["bpm"]=mixer.tempoBpm;
  tempo["lastBpm"]=lastBpm;tempo["pending"]=tempoDirty;tempo["storage"]=disk;
  auto chaseBeats=tempo.createNestedArray("chases");for(auto beats:mixer.chaseBeats)chaseBeats.add(beats);
  auto movementBeats=tempo.createNestedArray("movements");for(auto beats:mixer.movementBeats)movementBeats.add(beats);
  o["show"]=show->show;o["running"]=show->running;o["paused"]=show->paused;o["finished"]=show->finished;o["step"]=show->step;o["loop"]=show->loop;o["speed"]=show->speed;
  auto layers=o.createNestedArray("playbacks");
  for(unsigned i=0;i<playbackCount;++i) {const auto& l=mixer.layers[i];if(!l.used)continue;auto v=layers.createNestedObject();v["slot"]=i;v["instance"]=l.instance;v["pad"]=l.pad;v["kind"]=l.color?"color":l.movement?"movement":l.chase?"chase":"scene";if(l.color){auto values=v.createNestedArray("rgbw");for(auto value:l.rgbw)values.add(value);}v["preview"]=l.preview;if(l.movement){v["cycle"]=l.motion.cycle;v["pattern"]=l.motion.pattern;}v["target"]=l.target;v["channels"]=l.mask.count();v["running"]=(l.chase||l.movement)&&l.player.running;v["paused"]=(l.chase||l.movement)&&l.player.paused;v["finished"]=l.chase&&l.player.finished;v["step"]=l.player.step;v["speed"]=l.player.speed;}
  if(sequence.active){layers.clear();auto v=layers.createNestedObject();v["slot"]=0;v["instance"]=sequence.instance;v["pad"]=sequence.pad;v["kind"]="sequence";v["target"]=sequence.index;v["channels"]=512;v["running"]=true;v["paused"]=sequence.paused;v["speed"]=100;uint64_t t=sequence.time(millis());unsigned cue=0;for(;cue<store.sequences[sequence.index].count;++cue){auto d=uint64_t(store.sequences[sequence.index].cues[cue].seconds)*1000;if(t<d)break;t-=d;}v["step"]=cue;const uint64_t length=uint64_t(sequenceSeconds(store.sequences[sequence.index]))*1000,elapsed=sequence.time(millis());v["remainingMs"]=elapsed>=length?0:length-elapsed;o["activePad"]=sequence.pad;o["running"]=true;o["paused"]=sequence.paused;}
  std::string out;serializeJson(doc,out);return out;
}
std::string catalog() { return catalogJson(store); }
std::string exportItem(const std::string& kind,unsigned index) {
  DynamicJsonDocument doc(20000); auto root=doc.to<JsonObject>(); root["schema"]=kind=="scene"?2:1; root["kind"]=kind;
  root["patch"]=patchKey(store);
  if (kind=="scene" && index<sceneCount && store.scenes[index].used) writeScene(root.createNestedObject("item"),store.scenes[index]);
  else if (kind=="show" && index<showCount && store.shows[index].used) writeShow(root.createNestedObject("item"),store.shows[index]);
  else if(kind=="sequence"&&index<sequenceCount&&store.sequences[index].used)writeSequence(root.createNestedObject("item"),store.sequences[index]);
  else return {};
  std::string out; serializeJson(doc,out); return out;
}
std::string exportPresets() {
  DynamicJsonDocument doc(4096); auto root=doc.to<JsonObject>();root["format"]="dmx-color-presets";root["schema"]=1;
  writePresets(root.createNestedArray("presets"),store.presets);std::string out;serializeJson(doc,out);return out;
}
int command(const std::string& json,std::string& message) {
  DynamicJsonDocument doc(24000);
  if (json.size()>4096 || deserializeJson(doc,json,DeserializationOption::NestingLimit(8)) || !doc.is<JsonObject>()) { message="Invalid or oversized JSON file"; return 400; }
  const auto root=doc.as<JsonObjectConst>(); const std::string a=root["action"]|"";
  unsigned index=0, n=0; auto& e=control::engine();
  message="Invalid command, name or value";
  if(a=="checkShow" || a=="importShow") {
    if(!idle()) {message="Stop playback and disarm the schedule before importing a show.";return 409;}
    auto next=std::unique_ptr<Library>(new(std::nothrow) Library{});
    if(!next){message="Not enough free memory; close extra browser tabs and retry.";return 503;}
    if(!showPackage(root["show"],store,*next,message))return 400;
    if(a=="checkShow")return 200;
    unsigned expected=0;
    if(!integer(root["revision"],0xffffffffu,expected)||expected!=revision){message="Library changed. Check the show file again.";return 409;}
    if(!realtime::retire()){message="Light engine did not acknowledge the library change";return 503;}
    for(unsigned i=0;i<showCount;++i)
      if(std::strcmp(store.shows[i].name,next->shows[i].name)!=0)mixer.chaseBeats[i]=0;
    for(unsigned i=0;i<movementCount;++i)
      if(std::strcmp(store.movements[i].name,next->movements[i].name)!=0)mixer.movementBeats[i]=0;
    store=std::move(*next);changed();queueTempoSave();
    message="Show imported. Save library to keep it after restart.";return 200;
  }
  if(a=="tempo"){
    if(sequence.active||scheduler::locked()||(e.mode!=control::Mode::Manual&&e.mode!=control::Mode::Playback)){message="Take manual control before changing Live tempo";return 409;}
    if(root.containsKey("kind")){
      const auto kind=root["kind"]|"";unsigned count=0;
      if(!integer(root["beats"],16,count))return 400;
      if(std::strcmp(kind,"chase")==0){
        if(!integer(root["index"],showCount-1,index)||!store.shows[index].used)return 400;
      }else if(std::strcmp(kind,"movement")==0){
        if(!integer(root["index"],movementCount-1,index)||!store.movements[index].used)return 400;
      }else return 400;
      const bool chase=std::strcmp(kind,"chase")==0;
      auto& beats=chase?mixer.chaseBeats[index]:mixer.movementBeats[index];
      if(beats==count)return 200;
      mixer.update(store,e,millis());
      beats=uint8_t(count);
      for(auto& layer:mixer.layers)if(layer.used&&!layer.preview&&(chase?layer.chase:layer.movement)&&layer.target==index)layer.player.speed=uint16_t(mixer.tempoSpeed(layer));
    }else{
      unsigned rate=0,bpm=0;
      if(!integer(root["rate"],400,rate)||rate<25||!integer(root["bpm"],240,bpm)||(bpm&&bpm<30))return 400;
      if(rate==mixer.tempoRate&&bpm==mixer.tempoBpm)return 200;
      mixer.update(store,e,millis());mixer.tempoRate=rate;mixer.tempoBpm=bpm;mixer.applyTempo();
      if(bpm)lastBpm=bpm;
    }
    queueTempoSave();return 200;
  }
  if (a=="save") { if (!save()) { message="Save failed; wait 10 seconds and try again"; return 503; } return 200; }
  if(a=="playSequence"){if(!integer(root["index"],sequenceCount-1,index)||!sequenceStart(index,-1,false,millis())){message="Choose Manual and a valid show";return 409;}return 200;}
  if(sequence.active&&a!="launchPad"){
    const bool stop=a=="stopOutput"||a=="stop"||a=="stopLayer",restart=a=="restartAll"||a=="restartLayer",pause=a=="pause"||a=="resume";
    if(stop||restart||pause){if(scheduler::locked())return 409;
      if(root.containsKey("slot")){unsigned slot=0,instance=0;if(!integer(root["slot"],3,slot)||slot!=0||!integer(root["instance"],0xffffffffu,instance)||instance!=sequence.instance)return 409;}
      if(restart)return sequenceStart(sequence.index,sequence.pad,false,millis())?200:409;
      if(stop){cancel();e.setMode(control::Mode::Manual,millis());e.manual.fill(0);return 200;}
      sequence.tick(millis());sequence.paused=a=="pause";return 200;
    }
    message="Stop the active show before changing playback or the library";return 409;
  }
  if(a=="previewMovement") {
    Movement next;if(!readMovement(root["item"],store,next)){message="Choose reviewed position channels and valid movement settings";return 400;}
    if(!mixer.launchMovement(store,e,next,movementCount,-1,true,scheduler::locked(),millis(),true)){message="Choose Manual and make room for a playback before previewing";return 409;}return 200;
  }
  if(a=="launchPad") {
    if(!integer(root["index"],padCount-1,index) || (root.containsKey("restart") && !root["restart"].is<bool>()))return 400;
    const auto& pad=store.pads[index];if(pad.kind==PadKind::Sequence){if(!sequenceStart(pad.target,int(index),false,millis())){message="Choose Manual and a valid show";return 409;}return 200;}
    if(sequence.active){message="Stop the show before starting other pads";return 409;}
    if(!mixer.launchPad(store,e,index,root["restart"]|false,scheduler::locked(),millis())) {
      message="Could not start pad. Choose Manual, check the scene selection, or stop a playback if four are already active.";return 409;
    }
    return 200;
  }
  if(a=="stopOutput") {
    if(!mixer.stopAll(e,scheduler::locked(),millis())) { message="Take manual control before stopping pad output";return 409; }
    fog={};trigger.cancel();
    return 200;
  }
  if (a=="select") {
    if (!integer(root["index"],fixtureCount-1,index) || !store.fixtures[index].used || !rgbwProfile(store.fixtures[index].profile)) return 400;
    selected=index; syncPatch(); return 200;
  }
  if(a=="stopLayer" || a=="restartLayer" || ((a=="pause" || a=="resume")&&root.containsKey("slot"))) {
    unsigned slot=0,instance=0;
    if(!integer(root["slot"],playbackCount-1,slot) || !integer(root["instance"],0xffffffffu,instance))return 400;
    if(scheduler::locked() || !mixer.matches(slot,instance)) {message="Playback changed; refresh its controls";return 409;}
    update(millis());
    if(a=="stopLayer")return mixer.stop(store,e,slot,instance,millis())?200:409;
    if(a=="restartLayer") {const auto& l=mixer.layers[slot];if(l.color)return 200;if(l.movement){const auto m=l.motion;return mixer.launchMovement(store,e,m,l.target,l.pad,true,false,millis(),l.preview)?200:409;}const bool chase=l.chase;const unsigned target=l.target;const int pad=l.pad;return mixer.launch(store,e,chase,target,pad,true,false,millis())?200:409;}
    return mixer.pause(a=="pause",int(slot),instance)?200:409;
  }
  if(a=="restartAll") {
    if(scheduler::locked() || !mixer.active())return 409;
    struct Restart {bool used,chase,movement,preview;unsigned target;int pad;Movement motion;};std::array<Restart,playbackCount> old{};
    for(unsigned i=0;i<playbackCount;++i){const auto& l=mixer.layers[i];old[i]={l.used&&!l.color,l.chase,l.movement,l.preview,l.target,l.pad,l.motion};}
    for(const auto& l:old)if(l.used&&!(l.movement?mixer.launchMovement(store,e,l.motion,l.target,l.pad,true,false,millis(),l.preview):mixer.launch(store,e,l.chase,l.target,l.pad,true,false,millis())))return 409;
    return 200;
  }
  if (a=="pause" || a=="resume" || a=="stop" || a=="speed") {
    if(scheduler::locked() || !mixer.active()) {message="No Live playback is active";return 409;}
    update(millis());
    if(a=="stop"){fog={};trigger.cancel();return mixer.stopAll(e,false,millis())?200:409;}
    if(a=="speed") {if(!integer(root["value"],400,n)||n<25)return 400;mixer.speed(n);return 200;}
    return mixer.pause(a=="pause")?200:409;
  }
  if (a=="play") {
    if(!integer(root["index"],showCount-1,index))return 400;
    if(!mixer.launch(store,e,true,index,-1,false,scheduler::locked(),millis())) {message="Choose Manual and a chase whose steps include the same channels";return 409;}
    return 200;
  }
  if(a=="liveColor"||a=="saveColorScene") {
    unsigned expected=0,selection=0,level=0;std::array<uint8_t,4> values{};
    if(!integer(root["revision"],0xffffffffu,expected)||expected!=revision){message="Fixture patch changed; refresh and choose the fixtures again";return 409;}
    if(scheduler::locked()||(e.mode!=control::Mode::Manual&&e.mode!=control::Mode::Playback)){message="Take manual control before using Colors";return 409;}
    if(!integer(root["fixtures"],255,selection)||!root["dimmers"].is<bool>()||!integer(root["level"],255,level))return 400;
    const auto rgbw=root["rgbw"].as<JsonArrayConst>();if(rgbw.size()!=4)return 400;
    for(unsigned i=0;i<4;++i){unsigned v=0;if(!integer(rgbw[i],255,v))return 400;values[i]=uint8_t(v);}
    Scene next;if(!colorScene(store,selection,values,root["dimmers"].as<bool>(),uint8_t(level),next)){message="Choose reviewed fixtures with RGB or RGBW color groups";return 400;}
    if(a=="liveColor") {if(!mixer.launchColor(store,e,next,values,false,millis())){message="Four playbacks are already active. Stop one or choose overlapping color channels.";return 409;}return 200;}
    if(!integer(root["index"],sceneCount-1,index)||store.scenes[index].used){message="Choose an empty scene slot";return 409;}
    if(!label(root["name"],next.name))return 400;
    if(!realtime::retire()){message="Light engine busy; retry saving the scene";return 503;}
    store.scenes[index]=next;changed();message="Color scene added. Save library to keep it after restart.";return 200;
  }
  if(a=="fixtureDimmers"){
    unsigned expected=0;if(!integer(root["index"],fixtureCount-1,index)||!integer(root["value"],255,n)||!integer(root["revision"],0xffffffffu,expected)||expected!=revision){message="Fixture patch changed; refresh the controls";return 409;}
    if(!fixtureDimmers(store,e,index,uint8_t(n),scheduler::locked())){message="Choose Manual and a fixture with a dimmer";return 409;}return 200;
  }
  if (!idle()) { message="Stop playback or disarm the schedule before editing the library"; return 409; }
  if(!realtime::retire()){message="Light engine busy; retry the edit";return 503;}
  if(a=="deleteSelected"||a=="duplicateSelected") {
    if(e.mode!=control::Mode::Manual){message="Choose Manual before changing selected items.";return 409;}
    if(!root["confirm"].is<bool>()||!root["confirm"].as<bool>())return 400;
    unsigned expected=0,kindValue=0;
    if(!integer(root["revision"],0xffffffffu,expected)||expected!=revision){message="Library changed. Review the selection before continuing.";return 409;}
    if(!integer(root["kind"],4,kindValue)||(kindValue!=1&&kindValue!=2&&kindValue!=4))return 400;
    if(!root["indices"].is<JsonArrayConst>())return 400;
    const auto indices=root["indices"].as<JsonArrayConst>();
    const unsigned count=kindValue==1?sceneCount:kindValue==2?showCount:sequenceCount;
    if(!indices.size()||indices.size()>count)return 400;
    std::bitset<sceneCount> selection;
    for(const auto item:indices){unsigned slot=0;if(!integer(item,count-1,slot)||selection[slot])return 400;selection.set(slot);}
    if(mixer.active()){message="Stop all active pads before changing selected items.";return 409;}
    if(a=="duplicateSelected"){
      std::bitset<sceneCount> created;
      if(!duplicateSelection(store,static_cast<PadKind>(kindValue),selection,created)){message="Not enough empty slots, or the selection changed. Nothing duplicated.";return 409;}
      if(kindValue==2){unsigned dest=0;for(unsigned source=0;source<showCount;++source)if(selection[source]){while(!created[dest])++dest;mixer.chaseBeats[dest++]=mixer.chaseBeats[source];}queueTempoSave();}
      changed();message="Selected items duplicated. Save library to keep this after restart.";return 200;
    }
    for(unsigned i=0;i<count;++i)if(selection[i]){
      const char* name=kindValue==1?store.scenes[i].name:kindValue==2?store.shows[i].name:store.sequences[i].name;
      if((kindValue==1&&referenced(store,i))||(kindValue==2&&sequenceReferences(store,2,i))){message=std::string(name)+" is used by a chase or Show. Nothing deleted.";return 409;}
      if(kindValue==4&&scheduler::plan().target&&scheduler::plan().show==showCount+i){message=std::string(name)+" is selected in Schedule. Save a different schedule first. Nothing deleted.";return 409;}
    }
    if(!deleteSelection(store,static_cast<PadKind>(kindValue),selection)){message="Selection changed. Review the library before deleting. Nothing deleted.";return 409;}
    if(kindValue==2){for(unsigned i=0;i<showCount;++i)if(selection[i])mixer.chaseBeats[i]=0;queueTempoSave();}
    activePad=-1;changed();message="Selected items deleted. Save library to keep this after restart.";return 200;
  }
  if(a=="movement" || a=="deleteMovement") {
    if(!integer(root["index"],movementCount-1,index))return 400;
    if(a=="deleteMovement"&&sequenceReferences(store,3,index)){message="This movement is used by a Show";return 409;}
    Movement next;if(a=="movement"&&!readMovement(root["item"],store,next)){message="Choose reviewed position channels, cycle 0.5–120 s and valid limits";return 400;}
    const auto previous=store.movements[index];store.movements[index]=next;if(!sequencesValid(store)){store.movements[index]=previous;message="This change creates invalid or overlapping Show actions. Update the Show first";return 409;}if(a=="deleteMovement"){mixer.movementBeats[index]=0;queueTempoSave();unlinkPads(store,PadKind::Movement,index);}changed();return 200;
  }
  if(a=="clearPads") {
    if(!root["confirm"].is<bool>()||!root["confirm"].as<bool>())return 400;
    unsigned expected=0;if(!integer(root["revision"],0xffffffffu,expected)||expected!=revision){message="Library changed. Review the pad assignments before clearing.";return 409;}
    const auto previous=store.pads;
    if(!mixer.clearAssignments(store,scheduler::locked())){message="Stop all active pads before clearing their assignments.";return 409;}
    for(const auto& pad:previous)if(const auto channel=fogChannel(store,pad))e.manual[channel]=0;
    activePad=-1;changed();return 200;
  }
  if(a=="pad") {
    Pad next{};
    if(!integer(root["index"],padCount-1,index) || !readPad(root["item"],next)) return 400;
    if(next.kind!=PadKind::Empty && !padReady(store,next)) { message=next.kind==PadKind::Fog?"Choose a patched Fog channel":next.kind==PadKind::Trigger?"Choose a patched Trigger channel and, optionally, a Generic or Control selector on the same fixture":"Choose an existing scene, chase, movement or show";return 409; }
    if(const auto oldChannel=fogChannel(store,store.pads[index]))e.manual[oldChannel]=0;
    if(const auto newChannel=fogChannel(store,next))e.manual[newChannel]=0;
    store.pads[index]=next;for(auto& l:mixer.layers)if(l.used&&l.pad==int(index))l.used=false;
    if(activePad==int(index))activePad=-1;changed();return 200;
  }
  if(a=="preset" || a=="deletePreset") {
    if(!integer(root["index"],colors::count-1,index)) return 400;
    colors::Preset next;
    if(a=="preset" && !readPreset(root["item"],next)) { message="Enter a preset name and four RGBW values from 0 to 255";return 400; }
    store.presets[index]=next;changed();return 200;
  }
  if(a=="importPresets") {
    colors::Presets next{};
    if(!readPresets(root["presets"],next)) {message="Invalid color preset file";return 400;}
    store.presets=next;changed();return 200;
  }
  if(a=="resetPresets") {store.presets=colors::defaults();changed();return 200;}
  if(a=="profile" || a=="deleteProfile") {
    for(const auto& l:mixer.layers)if(l.used&&l.color){message="Turn Colors off before changing fixture profiles";return 409;}
    if(!integer(root["index"],fixtures::customCount-1,index)) return 400;
    fixtures::Profile next;
    if(a=="profile" && !fixtures::read(root["item"],next)) { message="Invalid profile. Use 1–32 channels, valid functions/ranges and at most 3500 JSON bytes. Fade is allowed only on intensity/color channels."; return 400; }
    for(const auto& f:store.fixtures) if(f.used && f.profile==index+3 && next.definition!=store.profiles[index].definition && !fixtures::capabilityUpdate(store.profiles[index],next)) { message="Profile is in use. Only capability settings can change; clone to a free slot for layout changes."; return 409; }
    size_t bytes=next.definition.size(); for(unsigned i=0;i<fixtures::customCount;++i) if(i!=index) bytes+=store.profiles[i].definition.size();
    if(bytes>fixtures::catalogBytes) { message="Profile library is full (9 KiB total). Remove unused profiles or simplify range descriptions."; return 400; }
    auto previous=std::move(store.profiles[index]);store.profiles[index]=std::move(next);
    if(!valid(store)){store.profiles[index]=std::move(previous);message="These capabilities invalidate an existing movement or scene. Adjust it first.";return 409;}
    syncPatch(); changed(); return 200;
  }
  if(a=="fixtureChannel" || a=="fixtureDefaults") {
    if(e.mode!=control::Mode::Manual || !integer(root["index"],fixtureCount-1,index) || !store.fixtures[index].used) { message="Choose Manual and a patched fixture first"; return 409; }
    const auto& f=store.fixtures[index]; const unsigned size=width(f.profile,store);
    if(a=="fixtureDefaults") { for(unsigned c=0;c<size;++c) if(!triggerReserved(f.address+c))e.manual[f.address+c]=fixtures::channel(f.profile,c,store.profiles).initial; }
    else { unsigned offset=0; if(!integer(root["channel"],size-1,offset) || !integer(root["value"],255,n)) return 400; if(triggerReserved(f.address+offset)){message="Use a Trigger pad in Live";return 409;} e.manual[f.address+offset]=uint8_t(n); }
    ++e.revision; return 200;
  }
  if (a=="convertMode") {
    for(const auto& l:mixer.layers)if(l.used&&l.color){message="Turn Colors off before changing fixture modes";return 409;}
    if (!integer(root["index"],fixtureCount-1,index) || !integer(root["profile"],2,n) || !store.fixtures[index].used || !rgbwProfile(n)) return 400;
    const auto old=store.fixtures[index];
    if (old.profile==n) return 200;
    if (!convertMode(store,index,n)) { message="Cannot convert: partial scenes include this fixture, addresses overlap, or 7CH effects cannot be represented in 4CH"; return 409; }
    if (old.profile==2 && (e.manual[old.address+1] || e.manual[old.address+6]>4)) std::fill_n(e.manual.begin()+old.address,7,0);
    convertFrame(e.manual,old.address,old.profile,n); e.setBlackout(true); syncPatch(); changed(); return 200;
  }
  if (a=="fixture" || a=="deleteFixture") {
    for(const auto& l:mixer.layers)if(l.used&&l.color){message="Turn Colors off before changing the fixture patch";return 409;}
    if (!integer(root["index"],fixtureCount-1,index)) return 400;
    const auto old=store.fixtures[index]; Fixture next{};
    if(a!="deleteFixture") {
      if(!label(root["name"],next.name) || !integer(root["profile"],fixtures::lastCustom,n)) return 400;
      next.profile=uint8_t(n); if(!integer(root["address"],512,n) || n<1) return 400;
      next.address=uint16_t(n); next.used=true;
    }
    if(!repatch(store,index,next)) { message="Address overlap/out of range, or a profile change/removal with saved scenes or movements. Remove its movements first, or use Ayra mode conversion."; return 409; }
    const auto original=e.manual;
    if(old.used) std::fill_n(e.manual.begin()+old.address,width(old.profile,store),0);
    if(next.used) { std::fill_n(e.manual.begin()+next.address,width(next.profile,store),0); if(old.used && old.profile==next.profile) std::copy_n(original.begin()+old.address,width(old.profile,store),e.manual.begin()+next.address); }
    e.setBlackout(true);
    syncPatch(); changed(); return 200;
  }
  if (a=="capture" || a=="captureNew" || a=="editScene" || a=="deleteScene" || a=="scene" || a=="renameScene" || a=="applyScene") {
    if (!integer(root["index"],sceneCount-1,index)) return 400;
    auto& scene=store.scenes[index];const auto previousScene=scene;unsigned capturePad=padCount,padColor=5;
    if(a=="captureNew"){
      unsigned expected=0;if(!integer(root["revision"],0xffffffffu,expected)||!root["assignPad"].is<bool>())return 400;
      if(root.containsKey("padColor")&&!integer(root["padColor"],7,padColor))return 400;
      const auto destination=captureDestination(store,index,expected,revision,root["assignPad"].as<bool>(),capturePad);
      if(destination!=CaptureDestination::Ready){message=destination==CaptureDestination::Stale?"Library changed; review the new scene before retrying":destination==CaptureDestination::NoPad?"All pads are assigned. Uncheck Assign to pad to create only the scene":"The scene slot is no longer empty; choose a new scene";return 409;}
    }
    if (a=="deleteScene") { if (referenced(store,index)) { message="This scene is referenced by a chase"; return 409; } scene=Scene{};unlinkPads(store,PadKind::Scene,index); }
    else if (a=="applyScene") {
      if (e.mode!=control::Mode::Manual || !scene.used) { message="Select Manual and a saved scene first"; return 409; }
      return mixer.launch(store,e,false,index,-1,false,scheduler::locked(),millis())?200:409;
    } else if (a=="renameScene") { if (!scene.used || !label(root["name"],scene.name)) return 400; }
    else {
      Scene next{};
      if (a=="capture" || a=="captureNew") {
        if (e.mode!=control::Mode::Manual || e.blackout) { message="Select Manual and release blackout before capturing a scene"; return 409; }
        if (!label(root["name"],next.name)) return 400;
        next.values=e.output(millis()); next.used=true;
        if(root.containsKey("maskHex") && (!root["maskHex"].is<const char*>() || !decodeMask(root["maskHex"].as<std::string>(),next.mask)))return 400;
        if(next.mask.none()) {message="Select at least one channel to record";return 400;}
        for(unsigned c=1;c<=512;++c)if(!next.mask[c])next.values[c]=0;
        if (!sceneValid(store,next)) { message="Scenes require reviewed profiles; clear unpatched and unreviewed channels"; return 409; }
      } else if(a=="editScene"){
        unsigned expected=0;
        if(!integer(root["revision"],0xffffffffu,expected)||expected!=revision){message="Library changed. Discard the draft and reopen the scene.";return 409;}
        if(!readScene(root["item"],store,next)||next.mask.none()){message="Enter a scene name and valid values for the selected channels.";return 400;}
      } else {
        if (!root["patch"].is<const char*>() || root["patch"].as<std::string>()!=patchKey(store)) { message="The imported file uses a different fixture patch"; return 409; }
        if (!readScene(root["item"],store,next)) return 400;
      }
      const auto previous=scene;scene=next;
      for(const auto& show:store.shows)if(show.used&&!showValid(store,show)) {scene=previous;message="This scene is used by a chase. All steps must include the same channels; use a new scene slot or change the chase first.";return 409;}
      if(!sequencesValid(store)){scene=previousScene;message="This change creates invalid or overlapping Show actions. Update the Show first";return 409;}
      for(auto& l:mixer.layers)if(l.used&&!l.chase&&!l.movement&&!l.color&&l.target==index)l.used=false;
    }
    if(!sequencesValid(store)){scene=previousScene;message="This change creates invalid or overlapping Show actions. Update the Show first";return 409;}
    if(a=="captureNew"&&capturePad<padCount){auto& pad=store.pads[capturePad];pad=Pad{};pad.kind=PadKind::Scene;pad.target=uint8_t(index);pad.color=uint8_t(padColor);}
    changed(); return 200;
  }
  if(a=="sequence"||a=="deleteSequence"){
    if(!integer(root["index"],sequenceCount-1,index))return 400;
    if(a=="deleteSequence"&&scheduler::plan().target&&scheduler::plan().show==showCount+index){message="This show is selected in Schedule. Save a different schedule before deleting it";return 409;}
    Sequence next;if(a=="sequence"&&!readSequence(root["item"],store,next)){message="Choose 1–16 steps, each with 1–4 scene/chase/movement actions on different channels, and 1–3600 seconds";return 400;}
    if(root.containsKey("patch")&&(!root["patch"].is<const char*>()||root["patch"].as<std::string>()!=patchKey(store)))return 409;
    store.sequences[index]=next;if(a=="deleteSequence")unlinkPads(store,PadKind::Sequence,index);changed();return 200;
  }
  if (a=="show" || a=="deleteShow") {
    if (!integer(root["index"],showCount-1,index)) return 400;
    if (root.containsKey("patch") && (!root["patch"].is<const char*>() || root["patch"].as<std::string>()!=patchKey(store))) { message="The imported file uses a different fixture patch"; return 409; }
    Show next{};
    if(a=="show"){
      const auto item=root["item"];
      if(!label(item["name"],next.name)||std::strspn(next.name," \t\r\n")==std::strlen(next.name)){
        message="Enter a chase name (up to 24 bytes).";return 400;
      }
      if(!readShow(item,store,next)){message="Check chase timing and scene selections. All steps must include the same channels.";return 400;}
    }
    if(sequenceReferences(store,2,index)&&!next.used){message="This chase is used by a Show";return 409;}
    const auto previous=store.shows[index];store.shows[index]=next;if(!sequencesValid(store)){store.shows[index]=previous;message="This change creates invalid or overlapping Show actions. Update the Show first";return 409;}if(a=="deleteShow"){mixer.chaseBeats[index]=0;queueTempoSave();unlinkPads(store,PadKind::Chase,index);}changed(); return 200;
  }
  return 400;
}
}
