// Sounds are made here, beside the page, so nothing stutters while they are.
import { make } from './kit.js'; import { SOUNDS } from './list.js';
onmessage = ({ data: n }) => { const a = make(n, SOUNDS[n]); postMessage({ n, a }, [a.buffer]); };
