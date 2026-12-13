#include "factory_reset.h"
#include "factory_reset_model.h"
#include "config.h"
#include "dmx.h"
#include <Arduino.h>
#include <Preferences.h>
#include <LittleFS.h>
#include <WiFi.h>
namespace {
factoryreset::Gesture gesture;
bool marker(bool pending) {
  Preferences nvs; if (!nvs.begin("dmx-reset",false)) return false;
  const bool ok=pending?nvs.putBool("pending",true)==1:nvs.remove("pending");
  nvs.end(); return ok;
}
bool clearNamespace(const char* name) {
  Preferences nvs; if (!nvs.begin(name,false)) return false;
  const bool ok=nvs.clear(); nvs.end(); return ok;
}
struct Store {
  bool pending=false;
  bool markPending() { pending=marker(true); return pending; }
  bool clearFiles() {
    // begin(false) selects the same named partition as normal startup, even
    // when a damaged filesystem cannot mount. Formatting must still be tried.
    LittleFS.begin(false); LittleFS.end(); return LittleFS.format();
  }
  bool clearNetwork() { return clearNamespace("dmx-net"); }
  bool clearAdmin() { return clearNamespace("dmx-admin") && clearNamespace("dmx-backup"); }
  bool finish() { return marker(false); }
};
void eraseAndRestart(bool alreadyPending) {
  gesture.stage=factoryreset::Stage::Erasing;
  dmx::publish(dmx::Frame{}); WiFi.mode(WIFI_OFF);
  Serial.println("FACTORY RESET: erasing network/admin credentials and all saved shows/layout/schedules");
  Store store; store.pending=alreadyPending;
  if (!factoryreset::erase(store,alreadyPending)) {
    gesture.stage=factoryreset::Stage::Failed;
    Serial.println(store.pending?"ERROR: factory reset incomplete; outputs remain zero. Power-cycle to retry the persisted reset.":"ERROR: reset intent could not be saved; nothing erased. Restart and try the physical recovery gesture again."); return;
  }
  Serial.println("FACTORY RESET complete. Restarting into first-time password setup.");
  ESP.restart();
}
}
namespace factoryreset {
void begin() {
  pinMode(config::buttonPin,INPUT_PULLUP);
  gesture.begin(digitalRead(config::buttonPin)==LOW,millis());
  Preferences nvs;
  if (!nvs.begin("dmx-reset",false)) { gesture.stage=Stage::Failed; return; }
  const bool pending=nvs.getBool("pending",false); nvs.end();
  if (pending) { eraseAndRestart(true); return; }
  if (gesture.active()) Serial.println("Recovery: keep FRONT button held for 10 seconds, release, then hold again for 2 seconds within 10 seconds to confirm FACTORY RESET. Release early to cancel.");
}
bool active() { return gesture.active(); }
bool update(uint32_t now) {
  const auto previous=gesture.stage;
  if (gesture.tick(digitalRead(config::buttonPin)==LOW,now)) {
    eraseAndRestart(false);
  }
  if (gesture.stage!=previous) {
    if (gesture.stage==Stage::Release) Serial.println("FACTORY RESET ready: release FRONT button, then hold again for 2 seconds within 10 seconds. This erases ALL saved configuration.");
    else if (gesture.stage==Stage::Idle) Serial.println("Factory reset cancelled; saved configuration retained");
  }
  return gesture.active();
}
uint32_t ledColor(uint32_t now) {
  if (gesture.stage==Stage::HoldingBoot) return 0x100600;
  if (gesture.stage==Stage::Release) return 0x100010;
  if (gesture.stage==Stage::Confirm) return (now/250)%2?0x101010:0;
  if (gesture.stage==Stage::ConfirmHolding || gesture.stage==Stage::Erasing) return 0x180000;
  return (now/150)%2?0x180000:0;
}
}
