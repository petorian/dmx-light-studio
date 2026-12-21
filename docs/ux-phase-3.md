# Stage interface contract

`data/interface.css` supplies the final theme for the document and Setup shadow roots. Base colors such as `--navy` and `--lime` feed semantic tokens such as `--bg`, `--panel`, `--text`, `--stage-accent` and `--stage-error`. Components use `--field-radius`, `--stage-control-border`, `--button-bg`, `--button-hover` and `--target`. Preserve the existing primary, secondary, danger, inline-add and info variants. The Stage scale uses 4 px increments for space and 12/13/14/16/20 px for metadata, labels, controls and status, sections and titles. Use monospace for numeric readouts.

Standard controls target 44 px. Dense cue controls use 32 px with an additional clickable header. Faders and fixture channel grids keep their native geometry. Live pad columns change at 390 and 520 CSS pixels, from two to three to four. Below 390 the output monitor gets a separate row. At 700 and below editor tools wrap, and at 760 and below cue actions move below the title. Short viewports release sticky controls to keep the editor reachable.

Library browsing filters the current browser snapshot and routes selection through the existing slot change event. The proportional timing strip uses programmed durations before Live tempo scaling. Preview builds substitute hardware setup handlers only in the demo directory.

The Studio UX workflow runs the static checks, local preview matrix, Live latency checks, editing workflows and profile round trip on Edge. Browser checks cover 320–1920 CSS pixels including a 320 px reflow viewport and landscape. Physical DMX output, device storage and actual browser zoom still need separate checks on hardware.
