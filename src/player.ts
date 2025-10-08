import { Decision } from './@types.js';

export class Player {
  name: string;
  coins: number;

  constructor(name: string, coins: number) {
    this.name = name;
    this.coins = coins;
  }

  play(): Decision {
    const rand = Math.random();
    if (rand < 0.33) return 'nothing';
    if (rand < 0.66 && this.coins > 0) return 'send';
    return 'hold';
  }
}


