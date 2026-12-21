# UX acceptance on the preview branch

Phase 5 applies the acceptance criteria in section 9 of the December 21 UX audit. The roadmap itself ends with Phase 4.

| Check | Result |
| --- | --- |
| Live pads and source changes | Desktop and mobile demo checks passed. They exercise layering, pause, Stop output at 100–2,000 ms of simulated latency, rejected commands, disconnect, layout and focus. |
| Control, Program and Setup | Demo checks passed for scene capture, pad assignment, draft retention, show and chase editing, schedule transitions, patch validation and profile round trips. |
| Keyboard and reflow | Tested at eleven widths from 320 to 1920 CSS px. Additional keyboard and text-spacing checks ran at 320 × 480, 390 × 600, 768 × 375 and 1366 × 720. Help dialog focus returned to its button after Escape. |
| Firmware and guides | ATOM S3 Lite build, native firmware tests, and both PDF and HTML guide builds and checks passed. The guides describe keyboard navigation in both timeline editors. |

At 390 × 600 CSS px, backward tabbing could hide focused controls behind the pinned toolbar in Chases and Shows. The page now brings focused controls into view. The Studio UX workflow covers both timelines in `tools/check-design-system.cjs`.

Physical acceptance remains open. On the controller, check DMX response, Stop and Blackout, latency over Wi-Fi and hotspot, and saved data after restart. Check real touch, browser zoom, and screen readers on the intended platforms. A timed A/B session with operators in low light is still needed to evaluate pad readability and usability.
