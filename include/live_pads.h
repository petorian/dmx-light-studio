#pragma once
#include "movement_wave.h"
namespace studio {
constexpr unsigned playbackCount=4;
struct LiveLayer {
  bool used=false,chase=false,movement=false,preview=false,color=false; Movement motion;uint32_t started=0,rendered=0;int pad=-1;unsigned target=0;uint32_t instance=0;
  std::array<uint8_t,4> rgbw{};
  ChannelMask mask;Player player;
};
class LayerMixer {
 public:
  std::array<LiveLayer,playbackCount> layers{};dmx::Frame base{};uint32_t generation=0,replacedAt=0;uint16_t replacedPads=0;
  std::array<uint8_t,showCount> chaseBeats{};
  std::array<uint8_t,movementCount> movementBeats{};
  unsigned tempoRate=100, tempoBpm=0;
  unsigned beats(const LiveLayer& layer) const {
    if(layer.chase)return chaseBeats[layer.target];
    if(layer.movement&&!layer.preview&&layer.target<movementBeats.size())return movementBeats[layer.target];
    return 0;
  }
  unsigned tempoSpeed(const LiveLayer& layer) const {
    const unsigned count=beats(layer);
    if(!count)return 100;
    if(!tempoBpm)return tempoRate;
    const uint64_t duration=layer.movement?uint64_t(layer.motion.cycle)*100:layer.player.duration;
    const uint64_t period=60000u*count;
    const uint64_t rate=(duration*tempoBpm+period/2)/period;
    return unsigned(std::max(uint64_t(25),std::min(uint64_t(400),rate)));
  }
  bool clearAssignments(Library& lib,bool locked){
    if(locked||active())return false;
    lib.pads={};return true;
  }
  bool active() const { for(const auto& l:layers)if(l.used)return true;return false; }
  bool moving() const { for(const auto& l:layers)if(l.used&&(l.chase||l.movement))return true;return false; }
  int findPad(int pad) const { if(pad<0)return -1;for(unsigned i=0;i<playbackCount;++i)if(layers[i].used&&layers[i].pad==pad)return int(i);return -1; }
  void clear(){for(auto& l:layers){l.used=false;l.player.stop();}base.fill(0);replacedPads=0;}
  uint16_t recentReplacements(uint32_t now)const{return uint32_t(now-replacedAt)<5000?replacedPads:0;}
  void replaceOverlaps(const Library& lib,const ChannelMask& incoming,uint32_t now,int incomingPad=-1) {
    // Release every channel owned by an evicted playback. Preserve actual
    // positions (including fine bytes), but stop its remaining light/effects.
    auto released=blackoutPolicy(lib);released.keep.reset();
    for(const auto& f:lib.fixtures)if(f.used)for(unsigned off=0;off<fixtures::width(f.profile,lib.profiles);++off){
      const auto channel=fixtures::channel(f.profile,off,lib.profiles);
      if(channel.position){released.keep.set(f.address+off);if(channel.fine)released.keep.set(f.address+channel.fine-1);}
    }
    replacedPads=0;replacedAt=now;
    for(auto& l:layers)if(l.used&&(l.mask&incoming).any()){
      if(l.pad>=0&&l.pad<int(padCount)&&l.pad!=incomingPad)replacedPads|=uint16_t(1u<<l.pad);
      for(unsigned c=1;c<=512;++c)if(l.mask[c]&&!released.keep[c])base[c]=released.values[c];
      l.used=false;l.player.stop();
    }
  }
  dmx::Frame composed(const Library& lib) const {
    auto frame=base;for(const auto& l:layers)if(l.used) {const auto& values=(l.chase||l.movement||l.color)?l.player.frame:lib.scenes[l.target].values;for(unsigned c=1;c<=512;++c)if(l.mask[c])frame[c]=values[c];}frame[0]=0;return frame;
  }
  void publish(const Library& lib,control::Engine& e,uint32_t now) {
    const auto frame=composed(lib);
    if(moving()) {e.setMode(control::Mode::Playback,now);e.playback=frame;}
    else {e.setMode(control::Mode::Manual,now);e.manual=frame;e.master=255;++e.revision;}
  }
  void update(const Library& lib,control::Engine& e,uint32_t now) {
    if(!active())return;
    if(e.mode!=control::Mode::Manual && e.mode!=control::Mode::Playback) {clear();return;}
    if(e.mode==control::Mode::Manual) {
      const auto actual=e.sourceOutput(now);base=actual;
      for(auto& l:layers)if(l.used) {
        if(l.movement||l.chase){l.used=false;continue;}
        if(!l.color&&(!lib.scenes[l.target].used||l.mask!=lib.scenes[l.target].mask)){l.used=false;continue;}
        const auto& values=l.color?l.player.frame:lib.scenes[l.target].values;
        for(unsigned c=1;c<=512;++c)if(l.mask[c]&&actual[c]!=values[c]){l.used=false;break;}
      }
    } else {
      for(auto& l:layers)if(l.used) {
        if(l.movement) {
          if(int32_t(now-l.player.last)<0)continue;
          const uint32_t delta=now-l.player.last;l.player.last=now;
          if(l.preview&&uint32_t(now-l.started)>=10000) {
            if(!l.player.paused){const uint32_t end=l.started+10000;const int32_t remaining=int32_t(end-(now-delta));if(remaining>0)l.player.elapsed+=uint64_t(remaining)*l.player.speed;}renderMovement(lib,l);
            for(unsigned c=1;c<=512;++c)if(l.mask[c])base[c]=l.player.frame[c];l.used=false;continue;
          }
          if(!l.player.paused)l.player.elapsed+=uint64_t(delta)*l.player.speed;
          if(uint32_t(now-l.rendered)>=25){l.rendered=now;renderMovement(lib,l);}
        } else if(l.chase)l.player.update(lib,now);
      }
      if(!moving())publish(lib,e,now);else e.playback=composed(lib);
    }
  }
  bool launch(const Library& lib,control::Engine& e,bool chase,unsigned target,int pad,bool restart,bool locked,uint32_t now) {
    if(locked || (e.mode!=control::Mode::Manual&&e.mode!=control::Mode::Playback))return false;
    if(chase ? target>=showCount||!lib.shows[target].used||!showValid(lib,lib.shows[target]) : target>=sceneCount||!lib.scenes[target].used||!sceneValid(lib,lib.scenes[target]))return false;
    const auto mask=chase?lib.scenes[lib.shows[target].steps[0].scene].mask:lib.scenes[target].mask;
    if(mask.none())return false;
    update(lib,e,now);
    const int same=findPad(pad);if(same>=0&&!restart)return true;
    int slot=-1;
    for(unsigned i=0;i<playbackCount;++i)if(!layers[i].used||(layers[i].mask&mask).any()){slot=int(i);break;}
    if(slot<0)return false; // Reject capacity before changing any active playback.
    const auto origin=e.sourceOutput(now);
    if(chase) {
      Scene from;std::strcpy(from.name,"Start");from.mask=mask;
      for(unsigned c=1;c<=512;++c)if(mask[c])from.values[c]=origin[c];
      if(!sceneValid(lib,from))return false;
    }
    base=origin;replaceOverlaps(lib,mask,now,pad);
    auto& l=layers[slot];l.used=false;l.player.stop();l.mask=mask;l.movement=false;l.preview=false;l.color=false;l.chase=chase;l.target=target;l.pad=pad;l.instance=++generation;
    if(chase&&!l.player.start(lib,target,origin,now))return false;
    l.player.speed=uint16_t(tempoSpeed(l));l.used=true;publish(lib,e,now);return true;
  }
  static void renderMovement(const Library& lib,LiveLayer& l) {
    const auto& m=l.motion;const unsigned address=lib.fixtures[m.fixture].address;
    for(unsigned i=0;i<m.count;++i){const unsigned c=address+m.offsets[i];
      const auto channel=fixtures::channel(lib.fixtures[m.fixture].profile,m.offsets[i],lib.profiles);
      const unsigned fine=channel.fine?address+channel.fine-1:0,v=movementPosition(m,i,l.player.elapsed,fine!=0);
      const unsigned source=fine?unsigned(l.player.origin[c])*256+l.player.origin[fine]:l.player.origin[c];
      const unsigned scale=fine?257:1,origin=std::max(unsigned(channel.minimum)*scale,std::min(unsigned(channel.maximum)*scale,source));
      // Ease into a new movement from the current source, including both bytes.
      const uint64_t blend=std::min(uint64_t(50000),l.player.elapsed);
      const unsigned value=unsigned((uint64_t(origin)*(50000-blend)+v*blend+25000)/50000);
      l.player.frame[c]=uint8_t(fine?value>>8:value);if(fine)l.player.frame[fine]=uint8_t(value);
    }
  }
  bool launchMovement(const Library& lib,control::Engine& e,const Movement& m,unsigned target,int pad,bool restart,bool locked,uint32_t now,bool preview=false) {
    if(locked||(e.mode!=control::Mode::Manual&&e.mode!=control::Mode::Playback)||!movementValid(lib,m))return false;
    update(lib,e,now);const int same=findPad(pad);if(same>=0&&!restart)return true;
    const auto mask=movementMask(lib,m);int slot=-1;
    for(unsigned i=0;i<playbackCount;++i)if(!layers[i].used||(layers[i].mask&mask).any()){slot=int(i);break;}
    if(slot<0)return false;
    const auto origin=e.sourceOutput(now);base=origin;replaceOverlaps(lib,mask,now,pad);
    auto& l=layers[slot];l.used=false;l.chase=false;l.color=false;l.movement=true;l.preview=preview;l.motion=m;l.mask=mask;l.target=target;l.pad=pad;l.instance=++generation;l.started=l.rendered=now;
    l.player.stop();l.player.running=true;l.player.speed=100;l.player.last=now;l.player.origin=l.player.frame=origin;
    l.player.speed=uint16_t(tempoSpeed(l));
    renderMovement(lib,l);l.used=true;publish(lib,e,now);return true;
  }
  bool launchColor(const Library& lib,control::Engine& e,const Scene& scene,const std::array<uint8_t,4>& rgbw,bool locked,uint32_t now) {
    if(locked||(e.mode!=control::Mode::Manual&&e.mode!=control::Mode::Playback)||!sceneValid(lib,scene)||scene.mask.none())return false;
    update(lib,e,now);int slot=-1;ChannelMask released=scene.mask;
    for(unsigned i=0;i<playbackCount;++i)if(layers[i].used&&layers[i].color){slot=int(i);released|=layers[i].mask;}
    if(slot<0)for(unsigned i=0;i<playbackCount;++i)if(!layers[i].used||(layers[i].mask&scene.mask).any()){slot=int(i);break;}
    if(slot<0)return false;
    base=e.sourceOutput(now);replaceOverlaps(lib,released,now);
    auto& l=layers[slot];l.used=false;l.player.stop();l.chase=l.movement=l.preview=false;l.color=true;l.mask=scene.mask;l.player.frame=scene.values;l.rgbw=rgbw;l.target=0;l.pad=-1;l.instance=++generation;l.used=true;
    publish(lib,e,now);return true;
  }
  bool launchPad(const Library& lib,control::Engine& e,unsigned pad,bool restart,bool locked,uint32_t now) {
    if(pad>=padCount||!padReady(lib,lib.pads[pad]))return false;
    const auto& p=lib.pads[pad];if(p.kind==PadKind::Sequence)return false; // Shows are exclusive and handled by the show runner.
    if(p.kind==PadKind::Movement)return launchMovement(lib,e,lib.movements[p.target],p.target,int(pad),restart,locked,now);return launch(lib,e,p.kind==PadKind::Chase,p.target,int(pad),restart,locked,now);
  }
  bool matches(unsigned slot,uint32_t instance) const {return slot<playbackCount&&layers[slot].used&&layers[slot].instance==instance;}
  bool stop(const Library& lib,control::Engine& e,unsigned slot,uint32_t instance,uint32_t now) {
    if(!matches(slot,instance))return false;
    update(lib,e,now);auto& l=layers[slot];if(!l.used)return false;
    base=e.sourceOutput(now);for(unsigned c=1;c<=512;++c)if(l.mask[c])base[c]=l.movement?l.player.frame[c]:0;
    l.used=false;publish(lib,e,now);return true;
  }
  bool stopAll(control::Engine& e,bool locked,uint32_t now) {
    if(locked||(e.mode!=control::Mode::Manual&&e.mode!=control::Mode::Playback))return false;
    clear();e.playback.fill(0);e.setMode(control::Mode::Manual,now);e.manual.fill(0);++e.revision;return true;
  }
  bool pause(bool value,int slot=-1,uint32_t instance=0) {
    if(slot>=0&&!matches(unsigned(slot),instance))return false;
    bool changed=false;for(unsigned i=0;i<playbackCount;++i){auto& l=layers[i];if(l.used&&(l.chase||l.movement)&&l.player.running&&(slot<0||int(i)==slot)){l.player.paused=value;changed=true;}}return changed;
  }
  void speed(unsigned value) {for(auto& l:layers)if(l.used&&(l.chase||l.movement)&&!beats(l))l.player.speed=uint16_t(value);}
  void applyTempo(){for(auto& l:layers)if(l.used&&beats(l))l.player.speed=uint16_t(tempoSpeed(l));}
  int leading() const {int out=-1;for(unsigned i=0;i<playbackCount;++i)if(layers[i].used&&(out<0||layers[i].instance>layers[out].instance))out=int(i);return out;}
};
}
