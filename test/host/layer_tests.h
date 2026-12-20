#pragma once
#include "live_pads.h"
#include "tempo_persistence.h"
#include "backup_model.h"
inline void layerTests(void (*checked)(bool,int)) {
#define L(v) checked((v),__LINE__)
  {
    auto fixture=std::make_unique<studio::Library>();auto& bank=*fixture;
    bank.fixtures[0].used=true;bank.fixtures[0].profile=2;std::strcpy(bank.fixtures[0].name,"Effects");
    for(unsigned i=0;i<3;++i){auto& scene=bank.scenes[i];scene.used=true;std::strcpy(scene.name,"Strobe");scene.mask.reset();bank.pads[i].kind=studio::PadKind::Scene;bank.pads[i].target=uint8_t(i);}
    for(unsigned c:{2u,6u,7u}){bank.scenes[0].mask.set(c);bank.scenes[0].values[c]=180;}
    bank.scenes[1].mask.set(2);bank.scenes[1].values[2]=90;
    bank.scenes[2].mask.set(3);bank.scenes[2].values[3]=210;
    control::Engine engine;engine.mode=control::Mode::Manual;engine.master=255;engine.manual[1]=100;engine.manual[4]=77;
    studio::LayerMixer layers;
    L(layers.launchPad(bank,engine,0,false,false,0));L(layers.launchPad(bank,engine,2,false,false,0));
    L(layers.launchPad(bank,engine,1,false,false,0));
    L(layers.findPad(0)<0&&layers.findPad(1)>=0&&layers.findPad(2)>=0);
    L(layers.recentReplacements(0)==1&&layers.recentReplacements(5000)==0);
    L(engine.manual[2]==90&&engine.manual[6]==0&&engine.manual[7]==0);
    L(engine.manual[1]==100&&engine.manual[3]==210&&engine.manual[4]==77);
    // A replacement chase releases leftovers immediately, while its owned
    // non-fading strobe channel holds until the transition ends, without a zero spike.
    bank.shows[0].used=true;std::strcpy(bank.shows[0].name,"Fade");bank.shows[0].count=1;bank.shows[0].steps[0]={1,1000,1000};
    bank.pads[3].kind=studio::PadKind::Chase;bank.pads[3].target=0;
    L(layers.launchPad(bank,engine,0,false,false,10));L(layers.launchPad(bank,engine,3,false,false,10));
    L(engine.playback[2]==180&&engine.playback[6]==0&&engine.playback[7]==0&&engine.playback[3]==210);
    layers.update(bank,engine,510);L(engine.playback[2]==180&&engine.playback[6]==0&&engine.playback[7]==0);
    layers.update(bank,engine,1010);L(engine.playback[2]==90&&engine.playback[6]==0&&engine.playback[7]==0);
  }
  {
    auto fixture=std::make_unique<studio::Library>();auto& bank=*fixture;auto& profile=bank.profiles[0];
    profile.count=6;profile.reviewed=true;profile.channels[0].function=fixtures::Function::Strobe;
    profile.channels[1].function=fixtures::Function::Pan;profile.channels[1].position=true;profile.channels[1].fine=3;
    profile.channels[3].function=fixtures::Function::Strobe;profile.channels[3].blackout=128;
    profile.channels[4].function=fixtures::Function::Strobe;profile.channels[4].blackout=-1;
    bank.fixtures[0].used=true;bank.fixtures[0].profile=3;std::strcpy(bank.fixtures[0].name,"Custom");
    for(unsigned i=0;i<2;++i){auto& scene=bank.scenes[i];scene.used=true;std::strcpy(scene.name,"Effect");scene.mask.reset();bank.pads[i].kind=studio::PadKind::Scene;bank.pads[i].target=uint8_t(i);}
    for(unsigned c=1;c<=5;++c){bank.scenes[0].mask.set(c);bank.scenes[0].values[c]=uint8_t(c*30);}
    bank.scenes[1].mask.set(1);bank.scenes[1].values[1]=80;
    control::Engine engine;engine.mode=control::Mode::Manual;engine.master=255;studio::LayerMixer layers;
    L(layers.launchPad(bank,engine,0,false,false,0));L(layers.launchPad(bank,engine,1,false,false,0));
    L(engine.manual[1]==80&&engine.manual[2]==60&&engine.manual[3]==90);
    L(engine.manual[4]==128&&engine.manual[5]==0); // Keep during blackout is not keep after eviction.
  }
  auto owned=std::make_unique<studio::Library>();auto& lib=*owned;
  auto& f=lib.fixtures[0];f.used=true;f.profile=2;std::strcpy(f.name,"Ayra");
  for(unsigned i=0;i<8;++i){auto& scene=lib.scenes[i];scene.used=true;std::strcpy(scene.name,"Cue");scene.mask.reset();scene.mask.set(i<2?3:i<4?2:i<6?4:5);scene.values[i<2?3:i<4?2:i<6?4:5]=uint8_t(i%2?0:200);}
  for(unsigned i=0;i<4;++i){auto& show=lib.shows[i];show.used=true;std::strcpy(show.name,"Chase");show.count=2;show.loops=0;show.steps[0]={uint8_t(i*2),1000,1000};show.steps[1]={uint8_t(i*2+1),1000,1000};}
  studio::defaultPads(lib);L(studio::valid(lib));
  control::Engine e;e.mode=control::Mode::Manual;e.master=255;e.manual[1]=100;
  studio::LayerMixer mixer;
  L(mixer.launchPad(lib,e,0,false,false,0));L(e.manual[3]==200&&e.manual[1]==100);
  L(mixer.launchPad(lib,e,2,false,false,0));L(e.manual[3]==200&&e.manual[2]==200);L(mixer.findPad(0)>=0&&mixer.findPad(2)>=0);
  L(mixer.launchPad(lib,e,1,false,false,0));L(e.manual[3]==0&&e.manual[2]==200);L(mixer.findPad(0)<0&&mixer.findPad(1)>=0&&mixer.findPad(2)>=0); // explicit zero is owned
  L(mixer.launchPad(lib,e,12,false,false,100));L(mixer.launchPad(lib,e,13,false,false,100));L(mixer.findPad(1)<0&&mixer.findPad(2)<0);
  mixer.update(lib,e,600);L(e.playback[3]==100&&e.playback[2]==200); // first fade begins at current cue values
  auto& color=mixer.layers[mixer.findPad(12)];const auto elapsed=color.player.elapsed;
  L(mixer.launchPad(lib,e,12,false,false,600));L(color.player.elapsed==elapsed);
  L(mixer.pause(true,mixer.findPad(12),color.instance));mixer.update(lib,e,1100);L(color.player.elapsed==elapsed);L(mixer.layers[mixer.findPad(13)].player.elapsed==100000);
  const auto movementElapsed=mixer.layers[mixer.findPad(13)].player.elapsed;
  L(mixer.launchPad(lib,e,0,false,false,1100));L(mixer.findPad(12)<0&&mixer.findPad(13)>=0);L(mixer.layers[mixer.findPad(13)].player.elapsed==movementElapsed);L(e.playback[3]==200); // color scene over ongoing movement
  auto slot=unsigned(mixer.findPad(0));auto instance=mixer.layers[slot].instance;
  L(!mixer.stop(lib,e,slot,instance+1,1100));L(mixer.stop(lib,e,slot,instance,1100));L(e.playback[3]==0&&mixer.findPad(13)>=0);
  e.setBlackout(true);mixer.update(lib,e,1600);L(e.output(1600)[2]==0);const auto time=mixer.layers[mixer.findPad(13)].player.elapsed;L(time>movementElapsed);e.setBlackout(false);
  L(mixer.launchPad(lib,e,0,false,false,1600));L(mixer.launchPad(lib,e,4,false,false,1600));L(mixer.launchPad(lib,e,6,false,false,1600)); // four disjoint playbacks
  auto& extra=lib.scenes[8];extra.used=true;std::strcpy(extra.name,"Extra");extra.mask.reset();extra.mask.set(6);extra.values[6]=100;
  lib.pads[8].kind=studio::PadKind::Scene;lib.pads[8].target=8;
  const auto frame=e.playback;L(!mixer.launchPad(lib,e,8,false,false,1600));L(e.playback==frame); // capacity failure is atomic
  auto& complete=lib.scenes[9];complete.used=true;std::strcpy(complete.name,"Complete");complete.values[1]=255;
  lib.pads[9].kind=studio::PadKind::Scene;lib.pads[9].target=9;
  L(mixer.launchPad(lib,e,9,false,false,1700));L(!mixer.moving()&&e.mode==control::Mode::Manual);L(e.manual==complete.values);
  L(std::count_if(mixer.layers.begin(),mixer.layers.end(),[](const auto& l){return l.used;})==1);
  e.setChannel(1,50);mixer.update(lib,e,1700);L(!mixer.active());L(e.manual[1]==50);
  L(mixer.launchPad(lib,e,0,false,false,1800));const auto last=e.manual;L(!mixer.launchPad(lib,e,2,false,true,1800));L(e.manual==last);
  e.mode=control::Mode::ArtNet;L(!mixer.launchPad(lib,e,0,false,false,1800));L(!mixer.stopAll(e,false,1800));
  e.mode=control::Mode::Scheduled;L(!mixer.launchPad(lib,e,0,false,false,1800));
  e.mode=control::Mode::Manual;e.setBlackout(true);L(mixer.stopAll(e,false,1900));L(e.blackout&&!mixer.active());L(std::all_of(e.manual.begin(),e.manual.end(),[](auto v){return !v;}));
  mixer.chaseBeats[0]=4;mixer.tempoRate=150;
  L(mixer.launchPad(lib,e,12,false,false,2000));L(mixer.launchPad(lib,e,13,false,false,2000));
  auto& follower=mixer.layers[mixer.findPad(12)];
  auto& ownSpeed=mixer.layers[mixer.findPad(13)];
  L(follower.player.speed==150&&ownSpeed.player.speed==100);
  mixer.update(lib,e,2200);L(follower.player.elapsed==30000);
  const auto tempoInstance=follower.instance;
  mixer.tempoBpm=120;mixer.applyTempo();
  L(follower.player.speed==200&&follower.player.elapsed==30000&&follower.instance==tempoInstance);
  mixer.update(lib,e,2300);L(follower.player.elapsed==50000&&ownSpeed.player.elapsed==30000);
  mixer.tempoBpm=240;mixer.chaseBeats[0]=1;mixer.applyTempo();L(follower.player.speed==400);
  L(mixer.stopAll(e,false,2300));
  auto& wave=lib.movements[0];wave.used=true;std::strcpy(wave.name,"Wave");
  studio::TempoSettings tempoSettings;tempoSettings.rate=145;tempoSettings.bpm=123;tempoSettings.lastBpm=123;
  tempoSettings.chases[0]=4;tempoSettings.movements[0]=8;
  StaticJsonDocument<2048> tempoDoc;
  studio::writeTempoSettings(tempoDoc.to<JsonObject>(),lib,tempoSettings);
  std::string serializedTempo;serializeJson(tempoDoc,serializedTempo);
  tempoDoc.clear();L(!deserializeJson(tempoDoc,serializedTempo));
  const auto restoredTempo=studio::readTempoSettings(tempoDoc.as<JsonObjectConst>(),lib);
  L(restoredTempo.bpm==123&&restoredTempo.lastBpm==123&&restoredTempo.rate==145);
  L(restoredTempo.chases[0]==4&&restoredTempo.movements[0]==8);
  std::strcpy(wave.name,"Different");
  L(studio::readTempoSettings(tempoDoc.as<JsonObjectConst>(),lib).movements[0]==0);
  wave={};tempoDoc["bpm"]=999;tempoDoc["lastBpm"]=0;
  const auto safeTempo=studio::readTempoSettings(tempoDoc.as<JsonObjectConst>(),lib);
  L(safeTempo.bpm==0&&safeTempo.lastBpm==120);
  L(studio::showValid(lib,lib.shows[0]));lib.scenes[1].mask.set(4);L(!studio::showValid(lib,lib.shows[0]));lib.scenes[1].mask.reset(4);
  const auto encoded=studio::maskHex(lib.scenes[0].mask);studio::ChannelMask decoded;L(studio::decodeMask(encoded,decoded)&&decoded==lib.scenes[0].mask);L(!studio::decodeMask(encoded.substr(1),decoded));L(!studio::decodeMask(std::string(128,'z'),decoded));
  auto snap=std::make_unique<backup::Snapshot>();snap->library=lib;auto next=std::make_unique<backup::Snapshot>();
  DynamicJsonDocument doc(backup::jsonCapacity);backup::write(doc.to<JsonObject>(),*snap);L(!doc.overflowed());L(backup::read(doc.as<JsonObjectConst>(),*next));L(next->library.scenes[1].mask==lib.scenes[1].mask&&next->library.scenes[1].values[3]==0);
  doc["scenes"][0].remove("maskHex");L(!backup::read(doc.as<JsonObjectConst>(),*next));
  // A real schema-4 archive has full scenes, and migrates exactly as full scenes.
  for(auto& scene:snap->library.scenes)if(scene.used)scene.mask=studio::allChannels();
  backup::write(doc.to<JsonObject>(),*snap);doc["schema"]=4;for(auto item:doc["scenes"].as<JsonArray>())if(!item.isNull())item.remove("maskHex");
  L(backup::read(doc.as<JsonObjectConst>(),*next));L(next->library.scenes[0].mask==studio::allChannels());L(next->library.scenes[0].values[3]==200);
  // Moving a patched fixture moves its recorded channel selection as well as its values.
  lib.shows[0].used=lib.shows[1].used=lib.shows[2].used=lib.shows[3].used=false;
  complete.used=false;auto moved=f;moved.address=20;L(studio::repatch(lib,0,moved));L(lib.scenes[0].mask[22]&&!lib.scenes[0].mask[3]&&lib.scenes[0].values[22]==200);L(studio::valid(lib));
  auto other=std::make_unique<studio::Library>();other->fixtures[0].used=true;std::strcpy(other->fixtures[0].name,"First");other->fixtures[1].used=true;other->fixtures[1].address=20;std::strcpy(other->fixtures[1].name,"Second");
  auto& scoped=other->scenes[0];scoped.used=true;std::strcpy(scoped.name,"Second only");scoped.mask.reset();scoped.mask.set(21);scoped.values[21]=99;
  L(studio::convertMode(*other,0,2));L(scoped.values[1]==0&&scoped.values[21]==99&&scoped.mask.count()==1);L(studio::valid(*other));
  auto old=std::make_unique<studio::LegacyLibrary>();old->fixtures[0].used=true;std::strcpy(old->fixtures[0].name,"Legacy");old->scenes[0].used=true;std::strcpy(old->scenes[0].name,"Old scene");old->scenes[0].values[2]=77;
  studio::migrateLegacy(*other,*old);L(other->scenes[0].mask==studio::allChannels()&&other->scenes[0].values[2]==77);
#undef L
}
