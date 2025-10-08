# game-theory

A multi-player game theory simulation exploring cooperation and defection dynamics.

Learn more: [Game theory — Wikipedia](https://en.wikipedia.org/wiki/Game_theory)

## How The Game Works

Each round, every player independently chooses one of three actions:
- **nothing** - don't participate in the round
- **send** - send a coin to the pool
- **hold** - hold your coins and collect from senders

### Payoff Rules

1. **If ALL participating players send**: Everyone who sent gets +2 coins (cooperation reward)
2. **If SOME send and SOME hold**:
   - Each sender loses 1 coin (cost to send)
   - Each holder gets base prize of 2 coins + 1 coin per sender (collecting all sent coins)
3. **If NOBODY sends** or **everyone chooses nothing**: No change

### Example (10 players, Round 1)

```
Players' decisions:
- p1, p7, p10: hold
- p2, p3, p5, p9: send (4 senders)
- p4, p6, p8: nothing

Result:
- Each sender (p2, p3, p5, p9): -1 coin (cost to send)
- Each holder (p1, p7, p10): +6 coins (2 base + 4 from senders)
- Nothing players: 0 change
```

This creates a **prisoner's dilemma**:
- If everyone cooperates (all send), everyone gains equally (+2 each)
- But there's an incentive to defect (hold) and profit from others' cooperation
- If everyone defects (all hold), nobody gains anything

## Run

Requires Bun.

1. Build and start server:
   - `bun run start`
2. Open browser to `http://localhost:3000`

Settings configurable via the Settings button:
- Number of players (2-20)
- Starting coins per player
- Tick speed (how fast rounds progress)
- Max rounds before game ends