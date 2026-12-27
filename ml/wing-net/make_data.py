"""Draw the training set in parallel. python make_data.py <count> <out.npz> [first seed]"""
import sys
from concurrent.futures import ProcessPoolExecutor

import numpy as np

from wings import sample


def chunk(r):
    xs, ys = zip(*(sample(s) for s in range(*r)))
    return np.stack(xs), np.stack(ys)


if __name__ == "__main__":
    n, out = int(sys.argv[1]), sys.argv[2]
    first = int(sys.argv[3]) if len(sys.argv) > 3 else 0
    with ProcessPoolExecutor(4) as pool:
        parts = list(pool.map(chunk, [(s, min(s + 100, first + n)) for s in range(first, first + n, 100)]))
    np.savez(out, x=np.concatenate([p[0] for p in parts]), y=np.concatenate([p[1] for p in parts]))
    print(n, "drawings ->", out)
