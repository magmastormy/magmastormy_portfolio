import { readWeights, think } from "./engine";

/** Keeps the network off the main thread, so the pencil never waits for it. */
const post = self.postMessage.bind(self) as (message: unknown, transfer?: Transferable[]) => void;

const ready = fetch("/wing-net.bin")
  .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`wing-net.bin: ${r.status}`))))
  .then((file) => {
    const net = readWeights(file);
    post({ kind: "ready", params: net.params, bytes: file.byteLength });
    return net;
  });
ready.catch((err) => post({ kind: "failed", message: String(err) }));

self.onmessage = async (e: MessageEvent<{ id: number; ink: Float32Array }>) => {
  const net = await ready.catch(() => null);
  if (!net) return;
  const t = performance.now();
  const thought = think(e.data.ink, net.layers);
  post({ kind: "thought", id: e.data.id, ms: performance.now() - t, ...thought }, [thought.fields.buffer, ...Object.values(thought.maps).map((m) => m.d.buffer)]);
};
