#include "network.h"
#include "network_policy.h"
#include "portal.h"
#include "config.h"
#include "admin_password.h"
#include <WiFi.h>
#include <ESPmDNS.h>
#include <esp_netif.h>
#include <esp_wifi.h>
#include <atomic>
#include "wifi_scan_model.h"
#include "control.h"
#include "studio.h"
#include "scheduler.h"
#include "artnet.h"

namespace {
settings::Config cfg{};
char secret[64]{},apName[33]{};
netpolicy::Policy policy;netpolicy::Button button;
bool ap=false,mdns=false,firstSetup=false,dhcp=false,staWasConnected=false;
// Wi-Fi callbacks run on a different task. Print from the control loop.
std::atomic<unsigned> staDisconnect{0}; // Zero means no pending event.
uint32_t lastDhcpCheck=0,lastApRetry=0,switchAt=0;
netpolicy::Action pending=netpolicy::Action::None;
wifiscan::Results found;std::atomic<bool> scanDone{false};bool scanning=false,scanStarted=false,scanTemporarySta=false,scanCancelled=false;
uint32_t scanAt=0,scanFinished=0,lastScan=0;const char* scanPhase="idle";const char* scanError="";
bool scanAllowed(){return !firstSetup&&policy.mode!=netpolicy::Mode::Connecting&&pending==netpolicy::Action::None&&!portal::restartPending()&&!scheduler::locked()&&control::engine().mode!=control::Mode::Playback&&control::engine().mode!=control::Mode::Scheduled&&!(control::engine().mode==control::Mode::ArtNet&&artnet::stats().active);}
bool supported(wifi_auth_mode_t auth){return auth==WIFI_AUTH_WPA2_PSK||auth==WIFI_AUTH_WPA_WPA2_PSK||auth==WIFI_AUTH_WPA3_PSK||auth==WIFI_AUTH_WPA2_WPA3_PSK;}
const char* security(unsigned auth){switch(auth){case WIFI_AUTH_OPEN:return "Open";case WIFI_AUTH_WEP:return "WEP";case WIFI_AUTH_WPA_PSK:return "WPA";case WIFI_AUTH_WPA2_PSK:return "WPA2";case WIFI_AUTH_WPA_WPA2_PSK:return "WPA/WPA2";case WIFI_AUTH_WPA3_PSK:return "WPA3";case WIFI_AUTH_WPA2_WPA3_PSK:return "WPA2/WPA3";default:return "Enterprise / other";}}
void finishScan(bool ok){
  if(scanTemporarySta&&policy.mode==netpolicy::Mode::Hotspot){WiFi.setAutoReconnect(false);WiFi.mode(WIFI_AP);WiFi.setSleep(false);}scanTemporarySta=false;
  WiFi.scanDelete();scanning=scanStarted=false;scanFinished=millis();scanPhase=ok?"ready":"error";
}
void cancelScan(){if(!scanning)return;if(scanStarted)esp_wifi_scan_stop();scanError="Search cancelled by a network mode change.";finishScan(false);}
void updateScan(uint32_t now){
  if(!scanning)return;
  if(!scanStarted){if(uint32_t(now-scanAt)<200)return;if(!scanAllowed()){scanError="Stop playback and wait for network connection before searching.";finishScan(false);return;}
    WiFi.scanDelete();scanDone.store(false);scanTemporarySta=policy.mode==netpolicy::Mode::Hotspot;
    if(scanTemporarySta){if(!WiFi.mode(WIFI_AP_STA)){scanError="Could not start network search.";finishScan(false);return;}WiFi.setAutoReconnect(false);wifi_config_t blank{};esp_wifi_set_config(WIFI_IF_STA,&blank);}
    wifi_scan_config_t options{};options.scan_type=WIFI_SCAN_TYPE_ACTIVE;options.show_hidden=false;options.scan_time.active.min=30;options.scan_time.active.max=90;options.home_chan_dwell_time=30;
    if(esp_wifi_scan_start(&options,false)!=ESP_OK){scanError="Wi-Fi search could not start. Try again shortly.";finishScan(false);return;}
    scanStarted=true;scanPhase="scanning";scanAt=now;return;
  }
  if(!scanAllowed()&&!scanCancelled){scanCancelled=true;scanError="Search stopped because playback or a network switch started.";esp_wifi_scan_stop();}
  if(scanDone.load(std::memory_order_acquire)){
    const int count=WiFi.scanComplete();if(count>=0&&!scanCancelled){found.clear();for(int i=0;i<count;++i){const auto name=WiFi.SSID(i);if(name==apName)continue;const auto auth=WiFi.encryptionType(i);found.add(name.c_str(),WiFi.RSSI(i),unsigned(auth),supported(auth));}scanError="";finishScan(true);}else{if(!*scanError)scanError="Network search failed. Try again.";finishScan(false);}return;
  }
  if(uint32_t(now-scanAt)>4000){esp_wifi_scan_stop();scanError="Network search timed out. You can enter the network name manually.";finishScan(false);}
}
IPAddress ip(const uint8_t* v){return IPAddress(v[0],v[1],v[2],v[3]);}
void stopMdns(){if(mdns){MDNS.end();mdns=false;}}
void startMdns(){stopMdns();mdns=MDNS.begin(cfg.hostname);if(mdns){MDNS.addService("artnet","udp",6454);MDNS.addService("http","tcp",80);}}
bool checkDhcp(){
  auto* netif=esp_netif_get_handle_from_ifkey("WIFI_AP_DEF");esp_netif_dhcp_status_t status=ESP_NETIF_DHCP_INIT;
  if(!netif||esp_netif_dhcps_get_status(netif,&status)!=ESP_OK)return false;
  if(status!=ESP_NETIF_DHCP_STARTED){esp_netif_dhcps_start(netif);if(esp_netif_dhcps_get_status(netif,&status)!=ESP_OK)return false;}
  return status==ESP_NETIF_DHCP_STARTED;
}
void printSetup(bool revealSecret=false){
  Serial.printf("HOTSPOT SSID=%s IP=192.168.4.1 DHCP=%s\n",apName,dhcp?"running":"starting");
  if(firstSetup)Serial.println("First setup: open hotspot; choose a password at http://192.168.4.1");
  else if(revealSecret)Serial.printf("HOTSPOT password=%s\n",secret);
  else Serial.println("Hotspot password unchanged. FRONT hold 3s retries saved Wi-Fi; no background scans.");
}
void startHotspot(uint32_t now){
  portal::disconnectClients();stopMdns();WiFi.setAutoReconnect(false);
  // Stop the station before starting AP. The radio must not scan for a missing router.
  WiFi.disconnect(false,false);WiFi.mode(WIFI_AP);staWasConnected=false;dhcp=false;
  const bool started=WiFi.softAP(apName,firstSetup?nullptr:secret,1,false,firstSetup?1:4);
  const bool configured=started&&WiFi.softAPConfig(IPAddress(192,168,4,1),IPAddress(192,168,4,1),IPAddress(255,255,255,0),IPAddress(192,168,4,2));
  ap=started&&configured;lastApRetry=lastDhcpCheck=now;
  if(!ap){Serial.println("ERROR: standalone hotspot initialization failed; retrying AP only");return;}
  WiFi.setSleep(false);dhcp=checkDhcp();if(!portal::rebind())Serial.println("ERROR: could not reopen HTTP listener on hotspot");startMdns();printSetup();
}
void tryClient(uint32_t now){
  portal::disconnectClients();stopMdns();if(ap)WiFi.softAPdisconnect(true);ap=dhcp=staWasConnected=false;
  WiFi.setAutoReconnect(false);WiFi.disconnect(false,false);WiFi.mode(WIFI_STA);WiFi.setHostname(cfg.hostname);WiFi.setSleep(false);
  const bool configured=cfg.staticIp?WiFi.config(ip(cfg.ip),ip(cfg.gateway),ip(cfg.mask),ip(cfg.dns)):WiFi.config(IPAddress(0U),IPAddress(0U),IPAddress(0U));
  if(!configured){Serial.println("ERROR: client IP configuration failed; falling back to standalone hotspot");policy.hotspot(now);startHotspot(now);return;}
  // Evaluate all matching access points, rather than taking the first channel hit.
  // Retries are allowed only while the station is active. startHotspot disables
  // them and removes STA, keeping standalone operation free of reconnect scans.
  WiFi.setScanMethod(WIFI_ALL_CHANNEL_SCAN);WiFi.setSortMethod(WIFI_CONNECT_AP_BY_SIGNAL);
  WiFi.setAutoReconnect(true);
  Serial.println("CLIENT: trying saved Wi-Fi for up to 30 seconds; strongest AP, automatic retries; blue LED flashes");WiFi.begin(cfg.ssid,cfg.password);
}
void act(netpolicy::Action action,uint32_t now){if(action!=netpolicy::Action::None)cancelScan();if(action==netpolicy::Action::TryClient)tryClient(now);else if(action==netpolicy::Action::StartHotspot)startHotspot(now);}
}
namespace network {
bool begin(){
  pinMode(config::buttonPin,INPUT_PULLUP);WiFi.persistent(false);settings::load(cfg);
  WiFi.setHostname(cfg.hostname);WiFi.mode(WIFI_STA);WiFi.setSleep(false);WiFi.setAutoReconnect(false);
  if(!settings::setupSecret(secret,sizeof(secret)))return false;
  const bool configured=cfg.ssid[0];if(!portal::begin(configured?secret:nullptr,cfg))return false;
  firstSetup=!adminauth::enrolled();const uint64_t mac=ESP.getEfuseMac();
  std::snprintf(apName,sizeof(apName),"DMX-Light-Studio-%06lx",static_cast<unsigned long>((mac>>24)&0xffffff));
  WiFi.onEvent([](WiFiEvent_t event,WiFiEventInfo_t){if(event==ARDUINO_EVENT_WIFI_SCAN_DONE)scanDone.store(true,std::memory_order_release);},ARDUINO_EVENT_WIFI_SCAN_DONE);
  WiFi.onEvent([](WiFiEvent_t,WiFiEventInfo_t info){
    staDisconnect.store(unsigned(info.wifi_sta_disconnected.reason)+1);
  },ARDUINO_EVENT_WIFI_STA_DISCONNECTED);
  Serial.printf("Wi-Fi diagnostics enabled; reset reason=%u\n",unsigned(esp_reset_reason()));
  const auto now=millis();act(policy.begin(!firstSetup&&configured,now),now);return true;
}
bool connected(){return policy.mode!=netpolicy::Mode::Hotspot&&WiFi.status()==WL_CONNECTED&&uint32_t(WiFi.localIP())!=0;}
bool portalActive(){return ap;}
bool initialSetup(){return firstSetup;}
bool usable(){return !firstSetup&&(ap||connected());}
bool restartPending(){return portal::restartPending();}
const settings::Config& config(){return cfg;}
const char* mode(){return netpolicy::name(policy.mode);}
const char* hotspotName(){return apName;}
bool hotspotDhcp(){return ap&&dhcp;}
unsigned hotspotClients(){return ap?WiFi.softAPgetStationNum():0;}
bool canTryClient(){return !firstSetup&&cfg.ssid[0];}
bool switchPending(){return pending!=netpolicy::Action::None;}
bool requestMode(bool hotspot){
  if(firstSetup||scanning||switchPending()||portal::restartPending()||(!hotspot&&!cfg.ssid[0]))return false;
  pending=hotspot?netpolicy::Action::StartHotspot:netpolicy::Action::TryClient;switchAt=millis();return true;
}
int requestScan(std::string& message){
  if(scanning){message="Wi-Fi search is already running.";return 200;}
  if(!scanAllowed()){message="Search when playback and Art-Net input are stopped, and the network is ready.";return 409;}
  const auto now=millis();if(lastScan&&uint32_t(now-lastScan)<15000){message="Please wait a few seconds before searching again.";return 429;}
  lastScan=scanAt=now;scanning=true;scanStarted=scanCancelled=false;scanPhase="queued";scanError="";message="Searching for Wi-Fi networks.";return 200;
}
std::string scanResults(){
  DynamicJsonDocument doc(4096);doc["stationEnabled"]=bool(WiFi.getMode()&WIFI_STA);doc["phase"]=scanPhase;doc["message"]=scanError;doc["allowed"]=scanAllowed();doc["ageMs"]=scanFinished?uint32_t(millis()-scanFinished):0;doc["retryMs"]=lastScan?15000-std::min(uint32_t(15000),uint32_t(millis()-lastScan)):0;
  auto rows=doc.createNestedArray("networks");for(unsigned i=0;i<found.count;++i){const auto& n=found.items[i];auto o=rows.createNestedObject();o["ssid"]=n.ssid;o["rssi"]=n.rssi;o["security"]=security(n.auth);o["supported"]=n.supported;}
  std::string out;serializeJson(doc,out);return out;
}
uint32_t ledColor(uint32_t now,bool traffic){if(policy.mode==netpolicy::Mode::Hotspot&&(!ap||(!dhcp&&uint32_t(now-lastApRetry)>5000)))return (now/250)%2?0x100000:0;return netpolicy::led(policy.mode,now,traffic);}
String address(){return connected()?WiFi.localIP().toString():ap?WiFi.softAPIP().toString():String("offline");}
String dhcpHostname(){auto* netif=esp_netif_get_handle_from_ifkey("WIFI_STA_DEF");const char* name=nullptr;return netif&&esp_netif_get_hostname(netif,&name)==ESP_OK&&name?String(name):String("unknown");}
void update(uint32_t now){
  if(const unsigned event=staDisconnect.exchange(0)){
    Serial.printf("WIFI STA disconnected reason=%u mode=%s previouslyOnline=%s uptimeMs=%lu\n",
      event-1,netpolicy::name(policy.mode),staWasConnected?"yes":"no",static_cast<unsigned long>(now));
  }
  if(!firstSetup){
    if(switchPending()&&uint32_t(now-switchAt)>=1000){const auto action=pending;pending=netpolicy::Action::None;act(action==netpolicy::Action::TryClient?policy.client(now):policy.hotspot(now),now);}
    const bool sta=connected();const auto action=policy.tick(sta,now);
    if(sta&&!staWasConnected){Serial.printf("CLIENT connected IP=%s hostname=%s.local\n",WiFi.localIP().toString().c_str(),cfg.hostname);if(!portal::rebind())Serial.println("ERROR: could not reopen HTTP listener on client");startMdns();}
    if(!sta&&staWasConnected)Serial.println("CLIENT lost; one 30-second reconnect window before standalone hotspot");
    staWasConnected=sta;act(action,now);
    if(button.tick(digitalRead(config::buttonPin)==LOW,now)){pending=netpolicy::Action::None;act(policy.toggle(now),now);}
  }
  if(policy.mode==netpolicy::Mode::Hotspot){
    if(!ap&&uint32_t(now-lastApRetry)>=5000)startHotspot(now);
    if(ap&&uint32_t(now-lastDhcpCheck)>=1000){lastDhcpCheck=now;dhcp=checkDhcp();}
  }
  updateScan(now);
  if(Serial.available()){const int c=Serial.read();if(c=='s'||c=='S')printSetup(true);}
  portal::update(now);
}
}
