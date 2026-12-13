# Stage / terminal visual refresh

The app and project website use the beam mark, deep ink blue, warm off-white
text and soft lime navigation. Live retains its original pad sizes and density:
four columns from 520 px, three from 390 px, two below 390 px. Names stay centered.
Fixture controls retain the colors of the channels they control.
The header output swatch remains visible in every workspace, including mobile.

The change affects browser assets, not the DMX engine, WiFi lifecycle, UART task,
fixture data format, blackout logic or persisted configuration. The shared app
theme is delivered through the existing compressed interface stylesheet; there
are no downloaded fonts, third-party scripts or extra engine timers.

## Website preview

`preview.html` embeds `demo/index.html`. The installer build generates this demo
from the real `data/` app files and a synthetic in-memory receiver. It does not
connect to a controller. Network/account/maintenance actions cannot affect a
device. Changes are reset by reloading. Sample playback illustrates the interface
and layering; it is not a physical fixture or complete DMX-engine simulation.

No demo assets are embedded in firmware. The demo document is noindex; its public
explanation page has normal SEO metadata and is included in the sitemap.

## Validation

- Firmware builds for ATOM S3 Lite; static RAM remains 142,312 bytes (43.4%).
- The compressed interface stylesheet grows from 2,962 to approximately 5,231 bytes.
- Existing Live geometry, centered names, toggle states, blackout pulse and reduced
  motion checks pass at 1200, 768, 550, 390 and 320 px.
- Layered scene/chase/strobe regression: 26 checks at each of 1200, 390 and 320 px.
  The test fixture now declares generic position metadata, and the obsolete ON
  badge assertion uses the actual `aria-pressed` toggle state.
- Real app + memory-only demo: all four workspaces, four Setup shadow views,
  pad toggling, independent color/movement layers and no real API requests.
- Project site: six pages at 1280, 768, 390 and 320 px; navigation, contrast,
  image loading and webflasher activation checks. No USB actions in site tests.
- SEO: eight canonical HTML pages, ten sitemap URLs, 348 internal targets.
- USB application-only update: configuration compared before/after, unchanged.
- Hardware smoke test: two minutes of Art-Net traffic repeating unchanged output
  while switching browser workspaces, zero restarts, DMX errors, disconnections or
  page errors, DMX approximately 40 Hz, minimum free heap 108,780 bytes.
  This is a short regression check, not an all-evening endurance certification.
- After restoring the original pad density, the production Live geometry test
  again verifies the original 4/3/2 breakpoints without clipped names. A second
  USB update and 60-second hardware check passed: three columns at 390 px,
  39.92 Hz DMX, minimum heap 120,224 bytes, no restarts/errors/disconnections and
  configuration unchanged.

## Matching user guides

After interface review, both guides were updated together for 0.26.1. All 37
existing screenshots were recaptured from the production app with synthetic data;
two detail figures show the common library-save action and the phone layout.
Both PDF and offline HTML editions include the beam identity and the same 39
figures. Shared procedures explain the always-visible output swatch, responsive
pad grid and isolated website preview. Duplicate USB instructions were removed.

The firmware version remains 0.26.1. Webflasher application/manifest filenames
contain the binary fingerprint so the new application cannot reuse a cached image.
