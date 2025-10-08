import { PlayerWorkerIn, PlayerWorkerOut } from './@types.js';
import { Player } from './player.js';

let player: Player | null = null;

// @ts-ignore
self.onmessage = (ev: MessageEvent<PlayerWorkerIn>) => {
  const msg = ev.data;
  if (msg.type === 'start') {
    player = new Player(msg.name, msg.coins);
    const out: PlayerWorkerOut = { type: 'ready', name: msg.name, coins: msg.coins };
    // @ts-ignore
    postMessage(out);
    return;
  }
  if (msg.type === 'decide') {
    if (!player) return;
    const d = player.play();
    const out: PlayerWorkerOut = { type: 'decision', name: player.name, decision: d };
    // @ts-ignore
    postMessage(out);
  }
};


