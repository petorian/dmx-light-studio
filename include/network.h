#pragma once
#include "settings.h"
#include <Arduino.h>

namespace network {
bool begin();
void update(uint32_t now);
const settings::Config& config();
bool portalActive();
bool initialSetup();
bool connected();
bool usable();
bool restartPending();
const char* mode();
const char* hotspotName();
bool hotspotDhcp();
unsigned hotspotClients();
bool canTryClient();
bool switchPending();
bool requestMode(bool hotspot);
int requestScan(std::string& message);
std::string scanResults();
uint32_t ledColor(uint32_t now,bool traffic);
String address();
String dhcpHostname();
}
