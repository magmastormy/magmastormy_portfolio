# WingNet

The small network behind `/draw`. It looks at an unfinished sketch of half a
butterfly and says, for every point on the paper, how far that point is from
each wing's edge and where on the wing it lies (`u`, front edge to back; `v`,
body to margin). A shader on the page paints veins, bands and eyespots in those
coordinates.

| | |
|---|---|
| Input | 64 x 128 drawing, plus x and y |
| Output | six 32 x 64 fields: distance, u and v for the forewing and the hindwing |
| Shape | encoder-decoder, 3 x 3 convolutions, one linear "glance" over the whole drawing |
| Training data | 14,000 wings made by `wings.py`, each with an untidy, often incomplete sketch |
| Shipped as | `public/wing-net.bin`, 8-bit weights |

## Run it

Python with `torch`, `numpy` and `pillow`; Node 24 or later. `DATA` is any folder outside the repository.

```
python make_data.py 7000 DATA/train-0.npz 0
python make_data.py 7000 DATA/train-1.npz 7000
python make_data.py 800 DATA/held.npz 9000000
python train.py DATA 13            # minutes
python train.py DATA 25 resume     # carry on from the last weights
python export.py DATA              # public/wing-net.bin and results/
node check-engine.mjs              # the browser engine against PyTorch
node check-link.mjs               # drawings sent as links, and how each shape flies
```

## Files

- `wings.py` draws the wings, the sketches and the answers
- `model.py`, `train.py`, `export.py` the network, its training and the 8-bit export
- `../../lib/wing-net/engine.ts` runs it in the browser; `kernel.ts` holds the WebAssembly loop
- `results/` every number: `training.csv`, `evaluation.csv`, `parity.csv`, `links.csv`, `flight-kinds.csv`

## What it can't do

It has only seen wings from one generator, so every score is on that kind of
drawing, not on sketches collected from people. If only one wing is drawn, the
other one is a guess: many different wings would fit.
