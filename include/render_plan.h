#pragma once
#include "movement_wave.h"
#include "fog_pads.h"
#include "trigger_pad.h"
namespace render {
constexpr uint32_t periodMs=25;
struct Step { const studio::Scene* scene=nullptr; uint32_t fade=0,hold=0; };
struct Axis { uint16_t channel=0,fine=0,origin=0; uint8_t minimum=0,maximum=255; };
struct Layer {
  bool movement=false,paused=false,preview=false;uint8_t count=0;uint16_t speed=100,loops=0;
  uint32_t stamp=0,expires=0;uint64_t elapsed=0,duration=0;
  studio::ChannelMask mask,fades;dmx::Frame origin{};
  std::array<Step,studio::stepCount> steps{};
  studio::Movement motion;std::array<Axis,studio::movementChannels> axes{};
};
inline void sequenceAction(dmx::Frame& frame,const studio::Library& lib,const studio::CueAction& a,uint64_t time,const studio::ChannelMask& fades){
  if(a.kind==1){const auto& scene=lib.scenes[a.target];for(unsigned ch=1;ch<=512;++ch)if(scene.mask[ch])frame[ch]=scene.values[ch];return;}
  if(a.kind==3){const auto& m=lib.movements[a.target];const auto& f=lib.fixtures[m.fixture];for(unsigned i=0;i<m.count;++i){const auto c=fixtures::channel(f.profile,m.offsets[i],lib.profiles);const auto value=studio::movementPosition(m,i,time*100,c.fine!=0);frame[f.address+m.offsets[i]]=uint8_t(c.fine?value>>8:value);if(c.fine)frame[f.address+c.fine-1]=uint8_t(value);}return;}
  const auto& chase=lib.shows[a.target];uint64_t duration=0;for(unsigned i=0;i<chase.count;++i)duration+=chase.steps[i].fade+chase.steps[i].hold;if(!duration)return;
  const auto loop=time/duration;uint64_t position=time%duration;unsigned step=0;while(step+1<chase.count&&position>=chase.steps[step].fade+chase.steps[step].hold){position-=chase.steps[step].fade+chase.steps[step].hold;++step;}
  const auto& target=lib.scenes[chase.steps[step].scene];const studio::Scene* from=step?&lib.scenes[chase.steps[step-1].scene]:loop?&lib.scenes[chase.steps[chase.count-1].scene]:nullptr;const auto fade=chase.steps[step].fade;
  for(unsigned ch=1;ch<=512;++ch)if(target.mask[ch]){const auto origin=from?from->values[ch]:0;frame[ch]=!fade||position>=fade?target.values[ch]:fades[ch]?uint8_t((uint64_t(origin)*(fade-position)+uint64_t(target.values[ch])*position+fade/2)/fade):origin;}
}
inline dmx::Frame sequenceFrame(const studio::Library& lib,const studio::Sequence& s,uint64_t time,const studio::ChannelMask& fades){
  dmx::Frame frame{};unsigned cue=0;for(;cue<s.count;++cue){const auto duration=uint64_t(s.cues[cue].seconds)*1000;if(time<duration)break;time-=duration;}if(cue>=s.count)return frame;
  const auto& c=s.cues[cue];for(unsigned j=0;j<c.count;++j)sequenceAction(frame,lib,studio::cueAction(c,j),time,fades);return frame;
}
struct Plan {
  const studio::Library* sequenceLibrary=nullptr;studio::SequenceClock sequence;studio::ChannelMask sequenceFades;
  dmx::Frame base{};std::array<Layer,4> layers{};uint8_t count=0;
  dmx::Blackout blackoutPolicy;
  studio::ChannelMask effectChannels;
  std::array<studio::EffectPulse,studio::padCount> fogPulses{};
  studio::TriggerPulse triggerPulse;
  bool blackout=false,automatic=false;uint32_t deadline=0,start=0;uint16_t address=1,speed=2000;uint8_t width=0,rgbOffset=0,master=255;
};
inline void applyEffects(const Plan& p,dmx::Frame& frame,uint32_t now,
                         studio::TriggerOutput* triggerOutput=nullptr,uint32_t frames=0) {
  if(p.effectChannels.none())return;
  for(unsigned c=1;c<=512;++c)if(p.effectChannels[c])frame[c]=0;
  if(!p.blackout&&(!p.deadline||int32_t(now-p.deadline)<0)){
    for(const auto& pulse:p.fogPulses)if(pulse.active(now))frame[pulse.channel]=255;
    if(p.triggerPulse.active(now)&&p.effectChannels[p.triggerPulse.channel]){
      if(!p.triggerPulse.selector){
        if(uint32_t(now-p.triggerPulse.started)>=p.triggerPulse.delayMs)frame[p.triggerPulse.channel]=255;
      }
      else if(triggerOutput)triggerOutput->apply(p.triggerPulse,frame,now,frames);
    }
  }
}
inline uint64_t elapsed(const Layer& l,uint32_t now) {
  if(l.preview&&int32_t(now-l.expires)>=0)now=l.expires;
  const int32_t delta=int32_t(now-l.stamp);return l.elapsed+(!l.paused&&delta>0?uint64_t(delta)*l.speed:0);
}
inline dmx::Frame calculate(const Plan& p,uint32_t now,bool applyBlackout=true) {
  if(p.deadline&&int32_t(now-p.deadline)>=0)return {};
  auto frame=p.sequenceLibrary?sequenceFrame(*p.sequenceLibrary,p.sequenceLibrary->sequences[p.sequence.index],p.sequence.time(now),p.sequenceFades):p.base;
  if(p.automatic){frame.fill(0);const auto step=dmx::testStep(now-p.start,p.speed);if(p.width==7)frame[p.address]=p.master;if(p.width&&step<4)frame[p.address+p.rgbOffset+step]=p.width==7?255:p.master;}
  else for(unsigned n=0;n<p.count;++n){const auto& l=p.layers[n];const auto time=elapsed(l,now);
    if(l.movement){
      for(unsigned i=0;i<l.motion.count;++i){const auto& a=l.axes[i];const unsigned scale=a.fine?257:1,origin=std::max(unsigned(a.minimum)*scale,std::min(unsigned(a.maximum)*scale,unsigned(a.origin)));
        const unsigned value=studio::movementPosition(l.motion,i,time,a.fine!=0);const auto blend=std::min(uint64_t(50000),time);
        const unsigned v=unsigned((uint64_t(origin)*(50000-blend)+value*blend+25000)/50000);frame[a.channel]=uint8_t(a.fine?v>>8:v);if(a.fine)frame[a.fine]=uint8_t(v);
      }
    }else if(l.count&&l.duration){
      unsigned index=0;const uint64_t loop=time/l.duration;uint64_t position=time%l.duration;
      const bool finished=l.loops&&time>=l.duration*l.loops;
      if(finished)index=l.count-1;else while(index+1<l.count&&position>=uint64_t(l.steps[index].fade+l.steps[index].hold)*100){position-=uint64_t(l.steps[index].fade+l.steps[index].hold)*100;++index;}
      const auto& target=l.steps[index].scene->values;
      const auto& from=index?l.steps[index-1].scene->values:loop?l.steps[l.count-1].scene->values:l.origin;
      const auto fade=uint64_t(l.steps[index].fade)*100;
      for(unsigned c=1;c<=512;++c)if(l.mask[c])frame[c]=finished||!fade||position>=fade?target[c]:l.fades[c]?uint8_t((uint64_t(from[c])*(fade-position)+uint64_t(target[c])*position+fade/2)/fade):from[c];
    }
  }
  frame[0]=0;
  if(applyBlackout){if(p.blackout)p.blackoutPolicy.apply(frame);applyEffects(p,frame,now);}
  return frame;
}
inline void chase(Layer& out,const studio::Library& lib,const studio::Player& player) {
  const auto& show=lib.shows[player.show];out.count=show.count;out.loops=show.loops;out.duration=player.duration;
  out.elapsed=player.elapsed;out.stamp=player.last;out.speed=player.speed;out.paused=player.paused||!player.running;
  out.origin=player.origin;out.fades=player.fades;out.mask=lib.scenes[show.steps[0].scene].mask;
  for(unsigned i=0;i<show.count;++i){const auto& step=show.steps[i];out.steps[i].scene=&lib.scenes[step.scene];out.steps[i].fade=step.fade;out.steps[i].hold=step.hold;}
}
}
