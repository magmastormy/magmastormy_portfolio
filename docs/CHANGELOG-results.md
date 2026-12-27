# Results changelog

Code changes live in [CHANGELOG-code.md](CHANGELOG-code.md). Raw numbers are in `ml/wing-net/results/*.csv`.

## 2026-12-28: WingNet, first version

**Setup.** 207,886 parameters after folding in the norms (208,278 while training). 14,000 generated drawings (seeds 0 to 13,999), batch 48, AdamW, cosine rate, four CPU threads. Two runs: 13 minutes from scratch (945 steps, peak rate 3e-3), then 25 minutes more (1,983 steps, peak rate 1.8e-3). 2,928 steps in all, about ten passes over the data.

**Held-out scores during training** (512 drawings, `training.csv`). The step count for the second run starts from the last logged step of the first, 750, so logged step 2,500 is really step 2,695.

| Logged step | Held-out loss | Forewing IoU | Hindwing IoU |
|---|---|---|---|
| 250 | 0.6007 | 0.7823 | 0.7327 |
| 750, end of run 1 | 0.4621 | 0.8510 | 0.7657 |
| 1250, second run at its peak rate | 0.4802 | 0.8348 | 0.7242 |
| 2500 | 0.4238 | 0.8569 | 0.7716 |

**Final scores by what was drawn** (200 new drawings each, 8-bit weights as shipped, `evaluation.csv`). IoU is the overlap between the predicted and the true wing.

| Drawn | Forewing IoU, run 1 | Forewing IoU, final | Hindwing IoU, run 1 | Hindwing IoU, final |
|---|---|---|---|---|
| Both wings | 0.9162 | 0.9253 | 0.9156 | 0.9223 |
| Forewing only | 0.9207 | 0.9283 | 0.6278 (not drawn) | 0.6238 (not drawn) |
| Part of the forewing | 0.8027 | 0.8136 | 0.6291 (not drawn) | 0.6310 (not drawn) |
| Scattered pieces | 0.8167 | 0.8295 | 0.8390 | 0.8451 |
| Hindwing only | 0.5564 (not drawn) | 0.5620 (not drawn) | 0.9186 | 0.9257 |

- The extra 25 minutes gained about one point on drawn wings and nothing clear on undrawn ones. An undrawn wing has many right answers, so more training on this setup is unlikely to help there.
- 8-bit weights cost at most 0.0027 IoU against 32-bit.
- These drawings come from the same generator as the training data. There is no score yet on sketches made by people.

**Browser engine against PyTorch** (`parity.csv`, one drawing, 12,288 values, Node on an 8-thread laptop with nothing else training).

| Engine | Largest difference | Median time per look |
|---|---|---|
| WebAssembly SIMD | 5.04e-5 | 15.47 ms |
| JavaScript | 5.08e-5 | 85.59 ms |

## 2026-12-28: after the drawing

**Links** (`links.csv`, from `check-link.mjs`). A butterfly has to look the same to the person it is sent to.

| Drawing | Points | Characters in the link | Furthest a line moved, out of 1200 |
|---|---|---|---|
| Swallowtail | 252 | 179 | 3.8 |
| One line | 51 | 70 | 3.2 |
| Star | 91 | 66 | 2.0 |
| Cat | 151 | 131 | 3.4 |
| A mad scribble | 3,600 | 2,732 | 27.8 |

- The first version moved the scribble's lines by 348: the simplifying got rougher for every line instead of every round. Fixed.
- A link cut off at any point is refused, and so were 20,000 random ones.

**Which kind of flyer a shape becomes** (`flight-kinds.csv`, the 800 held-out wings, true shapes). The limits were set from the quartiles of the same wings, so this shows that every kind turns up, not that the rule is right about real butterflies.

| Wanderer | Looper | Darter | Glider | Flutterer |
|---|---|---|---|---|
| 27.1% | 23.0% | 20.7% | 17.0% | 12.1% |

**Loading** (production build on the same laptop, headless Chrome, one run each).

| | Before | After |
|---|---|---|
| Opening a sent butterfly for the first time: the sender's name shows | 4.1 s | 2.0 s |
| The first pencil line | 4.8 s | 4.0 s |
| Home, opening flight starts: site's butterfly / visitor's own | 1.35 s | 1.37 s |

- "Before" waited for the painting shader to compile. It now compiles in the background.
