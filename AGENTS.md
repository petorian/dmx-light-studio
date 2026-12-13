# Project instructions

## User manuals — mandatory paired maintenance

The Dutch and English manuals must describe the same app version and behavior.
Whenever app behavior, navigation, procedures or screenshots change, update both
manual languages in the same change. Do not treat the English guide as optional.

- `tools/manual_content.py` owns the shared chapter/block/figure structure and
  Dutch text. `tools/manual_en.json` contains the matching English text, with the
  exact Dutch source alongside each translation. Update both fields when the
  Dutch source changes. Add/remove matching entries for structural changes.
- `tools/manual_locales.py` rejects missing, stale or obsolete content entries.
  Keep diagram labels, captions, cover text and accessibility labels bilingual.
  Screenshots and example item names are shared; do not silently rename examples
  in one language when they appear in screenshots.
- Build both languages together with `tools/build-manual.py --pdf`. Validate both
  with `tools/check-manual.py`, `tools/check-manual-locales.py` and
  `tools/check-manual-html.cjs`. Use the bundled Python/Playwright dependencies if
  they are not installed locally. Review rendered pages after layout changes.
- Publish the Dutch and English PDF and standalone HTML together. README links
  must point to the current editions. Keep the extensive manuals outside firmware.
