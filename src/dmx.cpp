#include "dmx.h"
#include "config.h"
#include <Arduino.h>
#include <esp_dmx.h>
#include <esp_timer.h>

namespace {
constexpr dmx_port_t port = DMX_NUM_1;
portMUX_TYPE lock = portMUX_INITIALIZER_UNLOCKED;
dmx::Frame pending{};
dmx::Stats counters{};
bool ready = false;

void fail() {
  portENTER_CRITICAL(&lock);
  ++counters.errors;
  counters.failed = true;
  portEXIT_CRITICAL(&lock);
}

void outputTask(void*) {
  dmx::Frame snapshot{};
  TickType_t wake = xTaskGetTickCount();uint64_t last=0;
  for (;;) {
    const uint64_t now=esp_timer_get_time();const uint32_t gap=last?uint32_t(now-last):0;last=now;
    portENTER_CRITICAL(&lock);counters.maxGapUs=std::max(counters.maxGapUs,gap);if(gap>config::framePeriodMs*1500)++counters.late;
    snapshot = pending;
    portEXIT_CRITICAL(&lock);
    if (dmx_write(port, snapshot.data(), snapshot.size()) != snapshot.size() ||
        dmx_send_num(port, snapshot.size()) != snapshot.size() ||
        !dmx_wait_sent(port, pdMS_TO_TICKS(100))) {
      // Do not touch a possibly active driver buffer after a timeout.
      fail();
      vTaskSuspend(nullptr);
    }
    portENTER_CRITICAL(&lock);
    ++counters.frames;
    portEXIT_CRITICAL(&lock);
    vTaskDelayUntil(&wake, pdMS_TO_TICKS(config::framePeriodMs));
  }
}
}

namespace dmx {
bool begin() {
  if (ready) return false;
  pinMode(config::txPin, OUTPUT);
  digitalWrite(config::txPin, HIGH);
  dmx_config_t cfg = DMX_CONFIG_DEFAULT;
  if (!dmx_driver_install(port, &cfg, nullptr, 0)) { fail(); return false; }
  if (!dmx_set_pin(port, config::txPin, DMX_PIN_NO_CHANGE, DMX_PIN_NO_CHANGE) ||
      dmx_set_baud_rate(port, config::baud) != config::baud ||
      dmx_set_break_len(port, config::breakUs) != config::breakUs ||
      dmx_set_mab_len(port, config::mabUs) != config::mabUs) {
    dmx_driver_delete(port);
    fail();
    return false;
  }
  if (xTaskCreatePinnedToCore(outputTask, "dmx-output", 4096, nullptr, 4,
                            nullptr, 1) != pdPASS) {
    dmx_driver_delete(port);
    fail();
    return false;
  }
  ready = true;
  return true;
}
bool publish(const Frame& frame) {
  if (!ready || frame[0] != 0) return false;
  portENTER_CRITICAL(&lock);
  pending = frame;
  portEXIT_CRITICAL(&lock);
  return true;
}
Stats stats() {
  portENTER_CRITICAL(&lock);
  const Stats result = counters;
  portEXIT_CRITICAL(&lock);
  return result;
}
}
