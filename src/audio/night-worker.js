import { fillBank } from './night-voices.js';

self.onmessage = ({ data: keys }) => {
  fillBank(keys, (key, data) => self.postMessage({ key, data }, [data.buffer]), 6);
};
