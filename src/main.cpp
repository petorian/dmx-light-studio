#include <Arduino.h>
#include <Adafruit_NeoPixel.h>
#include "config.h"
#include "dmx.h"
#include "network.h"
#include "artnet.h"
#include "control.h"
#include "studio.h"
#include "realtime.h"
#include "scheduler.h"
#include "factory_reset.h"
#include "backup.h"

#ifdef DMX_HARDWARE_TEST

namespace {
Adafruit_NeoPixel led(1, config::ledPin, NEO_GRB + NEO_KHZ800);
const char* names[] = {"rood", "groen", "blauw", "wit", "blackout"};
uint32_t started = 0;
uint32_t lastReport = 0;
uint32_t lastFrames = 0;
uint8_t lastStep = 255;
bool running = false;

void banner() {
  Serial.printf("\nESP32 Smart DMX %s | ATOM S3 Lite / ESP32-S3 / 8MB\n", config::version);
  Serial.printf("UART1 TX=GPIO%d RX=unconnected DE/RE=none MAX13487E auto\n", config::txPin);
  Serial.printf("%lu baud 8N2; BREAK=%lu us MAB=%lu us; startcode=0; channels=512; period=%lu ms\n",
                config::baud, config::breakUs, config::mabUs, config::framePeriodMs);
  Serial.println("Ayra Q-Par 6: 4CH / address 001; RGBW=channels 1..4; level=64/255; no network");
}
}

void setup() {
  Serial.begin(115200); // USB CDC: never wait for an attached monitor.
  led.begin();
  led.clear();
  led.show();
  banner();
  running = dmx::begin(); // Pending frame starts at blackout.
  started = lastReport = millis();
  if (!running) Serial.println("ERROR: DMX initialization failed");
}

void loop() {
  const uint32_t now = millis();
  const auto status = dmx::stats();
  if (running && !status.failed) {
    const uint8_t step = dmx::testStep(now - started, config::stepMs);
    if (step != lastStep) {
      const auto frame = dmx::testFrame(step, config::level);
      if (!dmx::publish(frame)) {
        running = false;
        Serial.println("ERROR: frame rejected");
      } else {
        lastStep = step;
        led.setPixelColor(0, led.Color(step == 0 || step == 3 ? 16 : 0,
                                     step == 1 || step == 3 ? 16 : 0,
                                     step == 2 || step == 3 ? 16 : 0));
        led.show();
        Serial.printf("Test=%s DMX[1..4]=%u,%u,%u,%u; [5..512]=0\n",
                      names[step], frame[1], frame[2], frame[3], frame[4]);
      }
    }
  } else {
    led.setPixelColor(0, ((now / 250) % 2) ? led.Color(16, 0, 0) : 0);
    led.show();
  }
  if (now - lastReport >= 5000) {
    banner(); // Also visible when the monitor connects after boot.
    Serial.printf("Frames=%lu rate=%.2f Hz errors=%lu failed=%s\n", status.frames,
                  (status.frames - lastFrames) * 1000.0 / (now - lastReport),
                  status.errors, status.failed ? "yes" : "no");
    if (lastStep < 5) Serial.printf("Active test=%s\n", names[lastStep]);
    lastReport = now;
    lastFrames = status.frames;
  }
  vTaskDelay(pdMS_TO_TICKS(5));
}
#else
namespace {
Adafruit_NeoPixel led(1, config::ledPin, NEO_GRB + NEO_KHZ800);
bool ready = false, pendingStart=false;
uint32_t lastReport = 0, lastFrames = 0, lastLed = 0;
void startApplication() {
  bool restored=false;
  if (!backup::recover(restored)) { ready=false; Serial.println("ERROR: restore recovery incomplete; startup blocked, output remains zero. Retry power or use physical factory reset."); return; }
  control::begin();
  if (restored) control::engine().setBlackout(true);
  studio::begin();
  ready = network::begin();
  if (!ready) { Serial.println("ERROR: network initialization failed; output remains blackout"); return; }
  if (network::initialSetup()) { Serial.println("First setup: choose an admin password before control is enabled"); lastReport=millis(); return; }
  artnet::begin(network::config());
  scheduler::begin();
  if(!realtime::begin()){ready=false;Serial.println("ERROR: light engine could not start");return;}
  control::update(millis(),true);
  lastReport = millis();
}
}
void setup() {
  Serial.begin(115200);
  led.begin(); led.clear(); led.show();
  Serial.printf("\nESP32 Smart DMX %s | ATOM S3 Lite | UART1 GPIO1 250000 8N2\n", config::version);
  ready=dmx::begin();
  factoryreset::begin();
  if (factoryreset::active()) { pendingStart=true; Serial.println("Physical recovery mode; normal control waits"); return; }
  if (!ready) { Serial.println("ERROR: DMX initialization failed; network not started"); return; }
  startApplication();
}
void loop() {
  uint32_t now = millis();
  const bool recovering=factoryreset::update(now);
  if (pendingStart && !recovering) { pendingStart=false; if (ready) startApplication(); now=millis(); }
  if (ready && !recovering) {
    network::update(now);
    if (network::initialSetup()) dmx::publish(dmx::Frame{});
    else {
      artnet::update(now,network::usable());
      scheduler::update();
      backup::update();
      control::update(millis()); // Network actions may have started playback after the loop timestamp.
    }
  }
  const auto dmxStatus = dmx::stats();
  const auto netStatus = artnet::stats();
  if (uint32_t(now-lastLed)>=50) {
    uint32_t color = led.Color(0,0,8);
    if (recovering) color=factoryreset::ledColor(now);
    else if (!ready || dmxStatus.failed) color = (now/250)%2 ? led.Color(16,0,0) : 0;
    else color = network::ledColor(now,netStatus.active);
    led.setPixelColor(0,color); led.show(); lastLed=now;
  }
  if (uint32_t(now-lastReport)>=5000) {
    Serial.printf("%s IP=%s wifi=%s setup=%s universe=%u ArtNet=%s rx=%lu accepted=%lu invalid=%lu ignored=%lu conflicts=%lu sequenceDrop=%lu polls=%lu replies=%lu sendErrors=%lu\n",
      config::version,network::address().c_str(),network::connected()?"up":"down",network::portalActive()?"on":"off",
      network::config().universe,netStatus.active?"active":"waiting",netStatus.received,netStatus.accepted,netStatus.invalid,netStatus.ignored,
      netStatus.conflicts,netStatus.outOfOrder,netStatus.polls,netStatus.replies,netStatus.sendErrors);
    Serial.printf("Hostname=%s DHCP=%s HTTP=80\n",network::config().hostname,network::dhcpHostname().c_str());
    Serial.printf("DMX frames=%lu rate=%.2f Hz errors=%lu failed=%s heap=%lu\n",dmxStatus.frames,
      (dmxStatus.frames-lastFrames)*1000.0/uint32_t(now-lastReport),dmxStatus.errors,dmxStatus.failed?"yes":"no",ESP.getFreeHeap());
    lastReport=now; lastFrames=dmxStatus.frames;
  }
  vTaskDelay(pdMS_TO_TICKS(2));
}
#endif
