# Code changelog

Results and measurements live in [CHANGELOG-results.md](CHANGELOG-results.md).

## 2026-12-28

### Added
- `/draw`: draw half a wing and a small neural network finishes the butterfly while you draw. "Watch it fly" lifts it off the page in 3D.
- What happens after the drawing:
  - The shape decides the flight (`lib/flight-style.ts`): glider, darter, flutterer, looper or wanderer. The page says which one it will be while the visitor is still drawing, and the flight leaves a dotted trail. Touch the butterfly and it goes round again.
  - It can be sent to someone. The link opens `/for-you`, where the lines are drawn again one by one and the butterfly takes off. The drawing is in the part of the link after the `#` (`lib/butterfly-link.ts`), so no server ever gets it, and analytics removes that part before counting a visit.
  - It takes the place of the site's own butterfly everywhere: on the desk at home (opening flight included), in the menu and on the reading pages, until it is let go from the menu.
  - "Follow it to my projects" flies it to the menu, then opens the projects.
  - `ml/wing-net`: wing generator, model, training, 8-bit export, engine check
  - `lib/wing-net`: browser engine in a web worker, with a hand-assembled WebAssembly SIMD convolution and a JavaScript fallback
  - `components/draw`: drawing page, painting shader, lift-off
- `lib/visitor-butterfly.ts`: keeps a visitor's butterfly in their own browser, as the network's six fields, so it can be painted sharply at any size.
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
- The 3D butterfly had saw-toothed edges and broken antennae on GPUs that report multisampling but don't apply it to cut-outs. Its edges are now blended.
- Painting shader: Intel's Direct3D compiler turns `fract(u * 9. - .5)` into a constant, so the reading view came out dark. It uses `floor` instead.
- Text and pencil overlapping on the phone home page, at 360 x 640, 390 x 664 and 393 x 852.
