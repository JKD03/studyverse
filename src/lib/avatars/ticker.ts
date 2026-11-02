/**
 * One requestAnimationFrame loop for every animated companion on the page, instead of one timer
 * each. The loop stops when nobody is subscribed, and browsers pause it in hidden tabs.
 */
type Tick = (dt: number, time: number) => void;

const subscribers = new Set<Tick>();
let frame = 0;
let last = 0;

function loop(now: number) {
  const dt = last ? Math.min(0.1, (now - last) / 1000) : 1 / 60;
  last = now;
  for (const fn of subscribers) fn(dt, now / 1000);
  frame = subscribers.size ? requestAnimationFrame(loop) : 0;
  if (!frame) last = 0;
}

export function subscribeTick(fn: Tick): () => void {
  subscribers.add(fn);
  if (!frame && typeof requestAnimationFrame !== "undefined") frame = requestAnimationFrame(loop);
  return () => {
    subscribers.delete(fn);
    if (!subscribers.size && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
      last = 0;
    }
  };
}

export const tickerSize = () => subscribers.size;
