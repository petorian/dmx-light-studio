# User guide refresh for the Stage interface

Both language editions describe the same 0.26.1 app and share 16 chapters and 39
screenshots. Each final PDF has 46 pages. The firmware and device configuration
were not changed for this documentation update.

- Recaptured all existing figures from the production browser assets using
  synthetic local examples. Added detail figures for the library-save action and
  the phone's three-column Live layout with the output swatch visible.
- Updated the common navigation, output-preview and responsive-pad explanations
  in Dutch and English. Documented the isolated online app preview.
- Kept the shared scene/chase/movement/Show model and the direct Live/Schedule
  relationships. Existing toggle, overlap, blackout and save semantics were checked
  against the current frontend; no prototype-only behavior was substituted.
- Removed duplicate USB-installation instructions in both languages.
- Applied the beam identity to both covers and kept light, readable body pages.
  Small tables stay with their headings; screenshots stay with their captions.
- Validated source-matched translations, numeric details, outlines, page references,
  image placement, list numbering, and all 39 figures. Rendered both complete PDFs
  and inspected contact sheets and full-size detail pages.
- Tested offline HTML at 1000 and 390 px: all figures load, no horizontal overflow,
  and no external network requests. Online guides use shared lazy-loaded images.
- PDFs are marked binary in Git to preserve their native data and cross-reference
  offsets; no whitespace transformations are applied to generated PDFs.

Stable PDF and HTML URLs are preserved. Publish both languages together. The
normal paired-build and validation commands in AGENTS.md remain required.
