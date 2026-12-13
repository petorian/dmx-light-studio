#include "artnet.h"
#include "artnet_protocol.h"
#include "dmx.h"
#include "control.h"
#include <Arduino.h>
#include <WiFi.h>
#include <lwip/sockets.h>
#include <fcntl.h>

namespace {
int udp=-1;
settings::Config cfg{};
artnet::Receiver receiver;
uint32_t received=0, invalid=0, ignored=0, polls=0, replies=0, sendErrors=0, filtered=0;
uint32_t retryAt=0, replyAt=0, lastPoll=0;
bool pendingReply=false, hadNetwork=false;
sockaddr_in pollSender{};
uint8_t packet[artnet::maxPacket+1]{};

bool openSocket() {
  udp=socket(AF_INET,SOCK_DGRAM,IPPROTO_UDP);
  if (udp<0) return false;
  int yes=1; setsockopt(udp,SOL_SOCKET,SO_BROADCAST,&yes,sizeof(yes));
  sockaddr_in local{}; local.sin_family=AF_INET; local.sin_port=htons(artnet::port); local.sin_addr.s_addr=INADDR_ANY;
  if (bind(udp,reinterpret_cast<sockaddr*>(&local),sizeof(local))<0 || fcntl(udp,F_SETFL,O_NONBLOCK)<0) {
    close(udp); udp=-1; return false;
  }
  return true;
}
void reply() {
  const IPAddress peer(pollSender.sin_addr.s_addr);
  IPAddress local=WiFi.softAPIP();
  bool dhcp=false;
  const IPAddress apMask(255,255,255,0);
  const bool apPeer=(WiFi.getMode() & WIFI_AP) &&
      (uint32_t(peer)&uint32_t(apMask)) == (uint32_t(WiFi.softAPIP())&uint32_t(apMask));
  if (!apPeer && WiFi.status()==WL_CONNECTED) {
    local=WiFi.localIP(); dhcp=!cfg.staticIp;
  }
  uint8_t mac[6]{}; if (local==WiFi.softAPIP()) WiFi.softAPmacAddress(mac); else WiFi.macAddress(mac);
  uint8_t address[4]={local[0],local[1],local[2],local[3]};
  const bool outputting=receiver.active && control::engine().mode==control::Mode::ArtNet && !control::engine().blackout;
  const auto data=artnet::pollReply(address,mac,cfg.universe,dhcp,outputting,cfg.loss);
  // Art-Net's protocol port is fixed for both source and destination.
  pollSender.sin_port=htons(artnet::port);
  if (sendto(udp,data.data(),data.size(),MSG_DONTWAIT,reinterpret_cast<sockaddr*>(&pollSender),sizeof(pollSender))==int(data.size())) ++replies;
  else ++sendErrors;
}
}
namespace artnet {
void begin(const settings::Config& config) {
  cfg=config; receiver=Receiver{};
  control::engine().receive(receiver.frame);
}
void update(uint32_t now, bool usable) {
  if (!usable && hadNetwork) {
    receiver.lose(cfg.loss); control::engine().receive(receiver.frame); pendingReply=false;
    if (udp>=0) close(udp);
    udp=-1;
  }
  hadNetwork=usable;
  if (receiver.expire(now,cfg.timeoutMs,cfg.loss)) {
    control::engine().receive(receiver.frame); Serial.println("Art-Net timeout; configured failsafe active");
  }
  if (!usable) return;
  if (udp<0) {
    if (int32_t(now-retryAt)<0) return;
    if (!openSocket()) { retryAt=now+3000; Serial.println("ERROR: UDP6454 bind failed; retrying"); return; }
    Serial.printf("Art-Net listening UDP6454 universe=%u timeout=%u ms failsafe=%s\n",cfg.universe,cfg.timeoutMs,cfg.loss==settings::Loss::Blackout?"blackout":"hold");
  }
  for (int i=0;i<8;++i) {
    sockaddr_in sender{}; socklen_t len=sizeof(sender);
    const int size=recvfrom(udp,packet,sizeof(packet),MSG_DONTWAIT,reinterpret_cast<sockaddr*>(&sender),&len);
    if (size<0) break;
    ++received;
    const Packet p=parse(packet,size_t(size),cfg.universe);
    if (p.kind==Kind::Invalid) { ++invalid; continue; }
    if (p.kind==Kind::Ignored) { ++ignored; continue; }
    if (p.kind==Kind::Poll) {
      ++polls;
      if (!pendingReply && (!lastPoll || uint32_t(now-lastPoll)>=1000)) {
        lastPoll=now; pollSender=sender; pendingReply=true; replyAt=now+(esp_random()%1000);
      }
    } else if (p.kind==Kind::Dmx) {
      const IPAddress peer(sender.sin_addr.s_addr);
      const uint8_t source[]={peer[0],peer[1],peer[2],peer[3]};
      if(!settings::sourceAllowed(cfg,source)) { ++filtered; continue; }
      const bool wasActive=receiver.active;
      if (receiver.ingest(p,sender.sin_addr.s_addr,now)) {
        control::engine().receive(receiver.frame);
        if (!wasActive) Serial.printf("Art-Net source acquired: %s physical=%u\n",IPAddress(sender.sin_addr.s_addr).toString().c_str(),p.physical);
      }
    }
  }
  if (pendingReply && int32_t(now-replyAt)>=0) { reply(); pendingReply=false; }
}
Stats stats() { return {received,receiver.accepted,invalid,ignored,receiver.conflicts,receiver.outOfOrder,polls,replies,sendErrors,filtered,receiver.active,udp>=0}; }
}
