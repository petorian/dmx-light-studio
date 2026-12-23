# DMX Light Studio — Standalone ESP32 DMX Controller

[Try the interactive app preview](https://petorian.github.io/dmx-light-studio/preview.html) — explore the actual interface with example data, without hardware.

Version **0.28.7** adds bulk selection, duplication and deletion for Scenes, Chases and Shows. The controller starts in Manual; choose Art-Net for an external sender. Wi-Fi signal strength appears beside the connection status while connected as a Wi-Fi client.

Free DMX lighting software for personal projects, running on **M5Stack ATOM S3 Lite**.
Create scenes, chases, generated movements and light shows with browser-based lighting
control. Run your saved show without a computer, or use the controller as a WiFi
Art-Net to DMX512 node with software such as QLC+.

**Free for personal and other permitted noncommercial use.** Hardware is not included.
The [PolyForm Noncommercial license](LICENSE) is source-available, not an OSI open-source license.

[Official website](https://petorian.github.io/dmx-light-studio/) ·
[USB webflasher](https://petorian.github.io/dmx-light-studio/flash.html) ·
[Hardware & wiring](https://petorian.github.io/dmx-light-studio/hardware.html) ·
[English guide](https://petorian.github.io/dmx-light-studio/manuals/guide-en.html) ·
[Nederlandse handleiding](https://petorian.github.io/dmx-light-studio/manuals/guide-nl.html) ·
[Community discussions](https://github.com/petorian/dmx-light-studio/discussions) ·
[Releases](https://github.com/petorian/dmx-light-studio/releases)

**0.28.7 — pre-1.0 preview.** The app is usable, but setup, recovery and release
installation still need broader hardware testing before a 1.0 stability promise.

![Live workspace with an armed Banner left Trigger pad showing a four-second countdown](installer/assets/app-overview.jpg)

Live pads combine independent effects on one DMX universe. Use the Live Tempo button to set BPM with tap tempo, a slider or numeric input, or adjust playback speed as a percentage. Chases and Movements can follow Live tempo, and the ESP32 remembers these choices after restart.

## Features

- One DMX universe, 512 channels, with an independent 40 Hz light engine.
- Manual fixture controls, RGB/RGBW groups, presets and a channel monitor.
- Scenes with explicit channel selections; chases and generated Movements.
- Up to four simultaneous Live pad playbacks on separate channels; toggle pads.
- Shows with timed steps and up to four simultaneous actions in each step.
- Scheduled starts with browser clock synchronization or NTP.
- Custom fixture profiles and fixture definition (.qxf) import.
- Art-Net input with source filtering and signal-loss behavior.
- Wi-Fi client operation or a standalone hotspot, backups and physical recovery.

## Hardware

The supported target is **M5Stack ATOM S3 Lite**, with an external RS485/DMX
transceiver. The firmware does not make the USB connector a DMX interface.
The project uses a MAX13487E AutoDirection module (TTL485 V2.0). See the
[illustrated wiring guide](https://petorian.github.io/dmx-light-studio/hardware.html)
and [technical notes](docs/hardware.md) before connecting lights.
Do not assume other ESP32-S3 boards use the same pins or peripherals.

## Build and flash

Install Python and [PlatformIO Core](https://docs.platformio.org/en/latest/core/installation/index.html), then run:

```sh
pio run -e atoms3-lite
pio run -e atoms3-lite -t upload --upload-port YOUR_SERIAL_PORT
```

This uploads firmware without formatting the configuration filesystem. Download
an application backup before updating an existing controller. The first boot of
a new or reset controller starts an open `DMX-Light-Studio-xxxxxx` hotspot.
Open `http://192.168.4.1`, choose a password and reconnect using that password.
You can then use the hotspot or configure an existing 2.4 GHz Wi-Fi network.

## Browser installer

[**Install DMX Light Studio →**](https://petorian.github.io/dmx-light-studio/flash.html)

Use desktop Chrome or Edge and a USB data cable. The page offers a first
installation (erases existing data) and an update for the current 8 MB layout.
Make a backup before updating and leave **Erase device** unchecked.
The 0.25.3 → 0.25.4 update was tested through the online installer on ATOM S3
Lite: saved configuration preserved, all workspaces loaded, two simultaneous
cold page loads passed and DMX remained near 40 Hz with zero errors. First
installation on an empty board remains unvalidated; this is still a preview.
Version 0.26.0 adds profile-based blackout with continuing movement and generic fixture help.
This build was reinstalled through the online updater on ATOM S3 Lite: the complete saved
configuration was identical afterwards, and every app section loaded at desktop and mobile
widths without JavaScript errors. Static web assets are compressed at build time to reduce
Wi-Fi transfer size; manifests and firmware URLs are fingerprinted to prevent stale updates.
The 0.26.0 test was a reinstall of the same version, not a cross-version web upgrade.

Version 0.28.6 arms a Live Trigger pad on the first tap and starts the pulse on a second tap on the same pad. The five-second countdown appears on the pad itself.

Version 0.28.5 adds an optional selection channel and wait time to Live Trigger pads. Use separate pads for a left/right banner with the values from the fixture’s DMX chart. Live also supports hold and timed fog pads. See [Live pads](docs/live.md).

Version 0.28.1 brings the Stage UX improvements to the main app. Live pads distinguish active, paused and empty states, Program groups creation with library capacity, and the Show and Chase timelines keep keyboard focus visible beneath pinned controls.

Version 0.28.0 adds direct scene capture from Control, explicit dimmer recovery,
free fixture/address suggestions, a Show timeline, and clearer playback and
schedule states. The browser demo marks its simulated network and storage.

Version 0.27.1 puts Colors behind a small Live button, with a color chip and a
panel that opens over the pads. Control retains expandable color controls.
Version 0.27.0 introduced shared Colors controls in Live and Control. Apply one color to
all reviewed RGB/RGBW fixtures or a selection, optionally include their dimmers,
and create a color-only scene in an empty slot. Colors shares the four playback
slots and replaces overlapping cues; independent movements continue.

Version 0.26.1 keeps Live pads focused on their name and type, with active playback
shown by the filled tile. Replacing an overlapping pad also releases the outgoing
playback’s other effect channels, preventing leftover strobe output. Position and
fine channels hold their current values. The 0.26.0 → 0.26.1 update was verified
through the online updater with configuration preserved and the real interface
checked at desktop and mobile widths.

## Support development

[**☕ Buy me a coffee on Ko-fi**](https://ko-fi.com/petorian)

This is a non-commercial hobby project maintained in my spare time. Optional
donations help with development and hardware testing, but do not buy priority
support, promised features or a release schedule. Installing and using the app
does not require a donation or an account.

## Community and feedback

Share your lighting setup, fixture profiles, photos and videos in
[GitHub Discussions](https://github.com/petorian/dmx-light-studio/discussions).
Questions and community answers belong there too; use [Issues](https://github.com/petorian/dmx-light-studio/issues)
for reproducible bugs. Start with the [guides and walkthroughs](https://petorian.github.io/dmx-light-studio/docs.html)
and [troubleshooting](https://petorian.github.io/dmx-light-studio/help.html).

A star helps other DIY lighting enthusiasts discover the project. Documentation,
tested fixture profiles and focused code improvements are welcome: see
[CONTRIBUTING.md](CONTRIBUTING.md) and [SUPPORT.md](SUPPORT.md). Replies and future
updates depend on available spare time; there is no support SLA.

## Manuals

The two guides cover the same chapters and procedures, with 48 current screenshots
of the Stage interface, including phone layout, output feedback and saving the library:

| Language | PDF | Standalone offline HTML |
| --- | --- | --- |
| Nederlands | [Handleiding](output/pdf/DMX-Light-Studio-Handleiding-NL-v0.28.7.pdf) | [HTML](output/html/DMX-Light-Studio-Handleiding-NL-v0.28.7.html) |
| English | [User guide](output/pdf/DMX-Light-Studio-User-Guide-EN-v0.28.7.pdf) | [HTML](output/html/DMX-Light-Studio-User-Guide-EN-v0.28.7.html) |

## Development and checks

Firmware dependencies are pinned in `platformio.ini`. Install `ziglang` to run
`tools/test-host.ps1` on Windows, or compile the same host test program with a
C++17 compiler using `include` and `.pio/libdeps/atoms3-lite/ArduinoJson/src` as
include directories after the PlatformIO build. Run `node tools/test-fixture-codec.js`
for the fixture codec checks. None of these host checks prove physical wiring or
an evening-long show on hardware.

`tools/build-manual.py --pdf` builds both language editions together. English
translations include their Dutch source; missing or stale translations block
building. See AGENTS.md for paired maintenance instructions.

## Website and discoverability

The [static website build](docs/seo.md) generates titles, canonical URLs, social
cards, bilingual guide metadata and sitemap.xml from `installer/_site.json`.
It also preserves the Google verification file. No analytics, tracking scripts
or additional website services are required.

## Before calling this 1.0

- Repeated first setup, client/hotspot fallback and recovery on supported hardware.
- A longer run combining Art-Net or local playback with the web interface.
- A verified release installer and an update retaining the full configuration.
- Backup/restore and documented compatibility across supported release versions.

## License

**Source available for noncommercial use**, under
[PolyForm Noncommercial 1.0.0](LICENSE). You may use, modify and share the original
project material for permitted noncommercial purposes. Commercial use requires
separate permission from the maintainer. This is not an OSI open-source license.
Third-party components keep their own terms; see [notices](THIRD_PARTY_NOTICES.md).
