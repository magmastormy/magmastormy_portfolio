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
