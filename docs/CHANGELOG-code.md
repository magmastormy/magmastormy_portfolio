# Code changelog

Results and measurements live in [CHANGELOG-results.md](CHANGELOG-results.md).

## 2026-12-28

### Added
- `/draw`: draw half a wing and a small neural network finishes the butterfly while you draw. "Let it go" lifts it off the page in 3D, and it replaces the living butterfly on the reading pages until it is let go from the menu.
  - `ml/wing-net`: wing generator, model, training, 8-bit export, engine check
  - `lib/wing-net`: browser engine in a web worker, with a hand-assembled WebAssembly SIMD convolution and a JavaScript fallback
  - `components/draw`: drawing page, painting shader, lift-off
- `lib/visitor-butterfly.ts`: keeps a visitor's butterfly in their own browser.
- `components/projects/Path.tsx`: "inside the system" path for each main project.
- Home: the pencil opens `/draw`.

### Changed
- Projects: every main project is a full-width room in its own colour, and the toy is the room.
- About and footer: new type and layout, no small numbered labels.
- Home on phones has its own composition: the name on two lines, the butterfly in flight above it with a dotted trail, left-aligned text. Everything below moved down by 90 units.
- Home: the opening animation follows real time, so it no longer drags on slow machines.
- Magnifying glass: only a click, tap or Enter starts the segmentation effect. Carrying the glass just magnifies. The effect ends by itself after about ten seconds, or on scroll, Escape, a click, or pressing the glass.
- Menu: paper-tag style, and "Let … go" when a visitor's butterfly is saved.

### Fixed
- Pressing the glass to stop the effect started it again. Pausing over a butterfly, or putting the glass down near one, also set it off.
- The 3D butterfly had saw-toothed edges and broken antennae where the browser gives no multisampling (many integrated GPUs). It now blends the texture's own soft edge there.
- Painting shader: Intel's Direct3D compiler turns `fract(u * 9. - .5)` into a constant, so the reading view came out dark. It uses `floor` instead.
- Text and pencil overlapping on the phone home page, at 360 x 640, 390 x 664 and 393 x 852.
