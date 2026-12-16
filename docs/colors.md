# Shared Colors controls — 0.27.0

In 0.27.1, Live has a Colors button next to Configure pads, with a server-confirmed
color chip. It opens a native modal dialog over the pads, with focus containment,
Close, Escape and backdrop dismissal. The pad grid does not move. Operate retains
the expandable Colors controls. Both views share the same selection and controls.
The quick view contains the saved color presets and Turn color off. Fixture
selection, a custom RGB/White value, optional dimmer level and scene creation
are under Fixtures, custom color & scene. The Live pad grid is unchanged:
4 columns at 520 px, 3 at 390–519 px, 2 below 390 px.

Only reviewed profiles with complete RGB groups qualify; each qualifying group
on a selected fixture receives the color. Named color groups still describe
sections of a fixture. Colorwheel-only, fixed macro, incomplete RGB and
unreviewed profiles are excluded. White is added, saturated at 255, to RGB
groups without a white component. Master dimmers are opt-in. Shutters,
strobe, fog, control, motion and laser channels are not automatically opened.

## Engine and persistence

- `liveColor` resolves a selection bitmask and RGBW values into one masked
  snapshot, stored in the existing Player frame of a LiveLayer. There is no
  new frame buffer, renderer clock, library slot or flash write per color.
- The layer shares the four-slot mixer, is identified as `color` in server
  status and uses the existing overlap/eviction policy. Changing the fixture
  selection also releases the previous Colors layer's unowned channels.
- Separate movement and strobe layers continue. An overlapping mixed-channel
  scene is replaced in full, including its movement/strobe if it owned them.
- Stop uses the existing instance-checked layer command. Restart all leaves
  a static color unchanged; dynamic layers restart normally.
- Art-Net, scheduled/exclusive Shows and exhausted playback capacity reject
  color commands without taking over or evicting non-overlapping playbacks.
- Library revision checks reject stale selections. Fixture/profile patch
  changes require Colors to be turned off first.
- `saveColorScene` creates an ordinary scene in an empty slot from the
  prepared RGBW selection, even during independent playback or blackout. It
  does not send its values to output. Save library persists it normally.
- Browser selection/custom-color controls are intentionally local and never
  resend on reconnection/navigation. Server status alone indicates activity.

## Validation

- `tools/test-host.ps1`: 1,428,372 checks passed, including mask/value resolution,
  RGB white fallback, dimmers, review/source/selection/capacity rejection,
  complete release of a replaced selection, motion continuity and blackout.
  Existing 8 simulated hours of movement pass on the host; this is not a
  physical device soak test.
- `tools/check-global-colors.cjs`: real production UI, local receiver, 1280,
  390 and 320 px; all/selected fixtures, movement coexistence, color scene,
  source guards, white fallback and unchanged pad columns pass.
- `tools/check-profile-draft.cjs`: previous metadata/review retention fix
  passes for new and existing profiles.
- `tools/check-stage-preview.cjs`: all workspaces and Setup views, source
  isolation, pad toggles, iframe and project-subdirectory loading pass at
  1280/768/390/320 px.
- Release build: 142,344 bytes static RAM (43.4%, +32 bytes), about 45.2% flash.
  DMX remains on the existing independent realtime task. No new timers or
  per-frame profile parsing were introduced.
- Both guides: 16 matching chapters, 41 screenshots, 576 translation entries;
  48-page PDFs and offline HTML checked together at desktop/phone widths.

0.27.1 was flashed application-only over USB after backing up and saving the
current library. Device validation compares the complete backup, excluding
firmware metadata, and checks the overlay without sending output commands.
This short hardware check does not establish all-evening stability.
