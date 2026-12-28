// The made sounds rendered beside the page, so that no picture waits for one (player.js asks, one after the other)
import { render } from './recipes.js';
self.onmessage = ({ data: { name, i } }) => { try { const q = render(name, i); self.postMessage({ name, i, ...q }, q.ch.map((a) => a.buffer)); } catch (e) { self.postMessage({ name, i, bad: e.message }); } };
