import { GAME_CONSTANTS } from './constants.js';

export type Decision = 'send' | 'hold' | 'nothing';

export type AppConfig = {
  startingCoins: number;
  tickMs: number;
  maxRounds: number;
  numPlayers: number;
};

export type RoundResult = {
  round: number;
  decisions: Record<string, Decision>;
  coins: Record<string, number>;
  changes: Record<string, number>;
};

export type DecisionMsg = {
  type: 'decision';
  name: string;
  decision: Decision;
};

export type GameState = 'idle' | 'running' | 'paused' | 'finished';

export type State = {
  coins: Record<string, number>;
  roundNumber: number;
  history: RoundResult[];
  gameState: GameState;
  animating: boolean;
  animationFrame: number;
  lastDecisions: Record<string, Decision> | null;
};

export const CANVAS_ID = 'game';

// PlayerWorker message types
export type PlayerWorkerStart = {
  type: 'start';
  name: string;
  coins: number;
};

export type PlayerWorkerDecide = {
  type: 'decide';
};

export type PlayerWorkerIn = PlayerWorkerStart | PlayerWorkerDecide;

export type PlayerWorkerOutInit = {
  type: 'ready';
  name: string;
  coins: number;
};

export type PlayerWorkerOutDecision = {
  type: 'decision';
  name: string;
  decision: Decision;
};

export type PlayerWorkerOut = PlayerWorkerOutInit | PlayerWorkerOutDecision;

let globalConfig: AppConfig = {
  startingCoins: GAME_CONSTANTS.DEFAULT_STARTING_COINS,
  tickMs: GAME_CONSTANTS.DEFAULT_TICK_MS,
  maxRounds: GAME_CONSTANTS.DEFAULT_MAX_ROUNDS,
  numPlayers: GAME_CONSTANTS.DEFAULT_NUM_PLAYERS,
};

export function getConfig(): AppConfig {
  return globalConfig;
}

export function updateConfig(config: Partial<AppConfig>): void {
  globalConfig = { ...globalConfig, ...config };
}

export function resetConfig(): void {
  globalConfig = {
    startingCoins: GAME_CONSTANTS.DEFAULT_STARTING_COINS,
    tickMs: GAME_CONSTANTS.DEFAULT_TICK_MS,
    maxRounds: GAME_CONSTANTS.DEFAULT_MAX_ROUNDS,
    numPlayers: GAME_CONSTANTS.DEFAULT_NUM_PLAYERS,
  };
}

