# Third-party components

The project license applies only to original DMX Light Studio material. These
components are obtained by PlatformIO and retain their own licenses. They are
not re-licensed under the project's noncommercial terms.

| Component | Pinned version | License | Source |
| --- | --- | --- | --- |
| esp_dmx | 4.1.0 | MIT | https://github.com/someweisguy/esp_dmx |
| ArduinoJson | 6.21.5 | MIT | https://github.com/bblanchon/ArduinoJson |
| Adafruit NeoPixel | 1.12.3 | LGPL-3.0 | https://github.com/adafruit/Adafruit_NeoPixel |
| Arduino-ESP32 core | 2.0.17 / PlatformIO package 3.20017.241212+sha.dcc1105b | LGPL-2.1-or-later for the Arduino core; components have additional notices | https://github.com/espressif/arduino-esp32/tree/2.0.17 |
| ESP-IDF components in the core package | As pinned by Arduino-ESP32 | Component-specific, including Apache-2.0 | https://github.com/espressif/esp-idf |

Copies of the direct library license texts are in third-party-licenses/. Consult
the pinned upstream source for component-specific copyright and license notices.
The build instructions fetch those exact packages and allow rebuilding with
modified LGPL library versions. See NOTICE for the applicable LGPL exception to
any conflicting project restrictions.

No third-party source or runtime credentials are embedded in this repository's
configuration. Dependencies are downloaded during the build.
