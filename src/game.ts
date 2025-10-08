import { AppConfig, CANVAS_ID, Decision, DecisionMsg, getConfig, RoundResult, State, updateConfig } from './@types.js';
import { GAME_CONSTANTS } from './constants.js';

let config: AppConfig = getConfig();
let workers: Worker[] = [];
let playerNames: string[] = [];
let state: State = {
  coins: {},
  roundNumber: 0,
  history: [],
  gameState: 'idle',
  animating: false,
  animationFrame: 0,
  lastDecisions: null,
};
let pending: Record<string, Decision> = {};
let interval: number | null = null;
let canvas: HTMLCanvasElement | null = null;
let ctx: CanvasRenderingContext2D | null = null;

function initPlayers() {
  playerNames = [];
  state.coins = {};
  for (let i = 0; i < config.numPlayers; i++) {
    const name = `p${i + 1}`;
    playerNames.push(name);
    state.coins[name] = config.startingCoins;
  }
}

function ensureWorkers() {
  if (workers.length > 0) return;
  for (const name of playerNames) {
    const w = new Worker('/dist/playerWorker.js', { type: 'module' });
    w.onmessage = (ev: MessageEvent<DecisionMsg | any>) => {
      const msg = ev.data;
      if (msg.type === 'decision') {
        pending[msg.name] = msg.decision;
        if (allDecided()) settleRound();
      }
    };
    w.postMessage({ type: 'start', name, coins: config.startingCoins });
    workers.push(w);
  }
}

function allDecided(): boolean {
  return playerNames.every(name => typeof pending[name] !== 'undefined');
}

function settleRound() {
  if (!allDecided()) return;
  state.lastDecisions = { ...pending };
  const oldCoins = { ...state.coins };

  const senders: string[] = [];
  const holders: string[] = [];

  for (const name of playerNames) {
    if (pending[name] === 'send') {
      senders.push(name);
    } else if (pending[name] === 'hold') {
      holders.push(name);
    }
    // 'nothing' players neither send nor hold
  }

  // Count only participating players (not 'nothing')
  const participating = senders.length + holders.length;

  // If all participating players send: everyone who sent gets prize
  if (senders.length > 0 && senders.length === participating) {
    for (const name of senders) {
      state.coins[name] += GAME_CONSTANTS.PRIZE_ALL_COOPERATE;
    }
  }
  // If some send and some hold: holders get base prize + collected coins, senders pay cost
  else if (senders.length > 0 && holders.length > 0) {
    for (const sender of senders) {
      state.coins[sender] -= GAME_CONSTANTS.COIN_COST_TO_SEND;
    }
    for (const holder of holders) {
      const collectedCoins = senders.length * GAME_CONSTANTS.COIN_VALUE_PER_SENDER;
      state.coins[holder] += GAME_CONSTANTS.BASE_PRIZE_FOR_HOLDERS + collectedCoins;
    }
  }
  // If nobody sends or everyone does nothing: no change

  state.roundNumber++;
  const changes: Record<string, number> = {};
  for (const name of playerNames) {
    changes[name] = state.coins[name] - oldCoins[name];
  }

  const result: RoundResult = {
    round: state.roundNumber,
    decisions: { ...pending },
    coins: { ...state.coins },
    changes,
  };
  state.history.push(result);
  if (state.history.length > GAME_CONSTANTS.MAX_HISTORY_ROUNDS) {
    state.history.shift();
  }

  pending = {};

  updateHistoryPanel();
  updateInfoPanel();

  if (state.roundNumber >= config.maxRounds) {
    state.gameState = 'finished';
    stop();
  }

  animateRound();
}

function animateRound() {
  state.animating = true;
  state.animationFrame = 0;
  const maxFrames = GAME_CONSTANTS.ANIMATION_FRAMES;
  const animate = () => {
    state.animationFrame++;
    draw();
    if (state.animationFrame < maxFrames) {
      requestAnimationFrame(animate);
    } else {
      state.animating = false;
      draw();
    }
  };
  requestAnimationFrame(animate);
}

function tick() {
  if (state.animating) return;
  ensureWorkers();
  for (const w of workers) {
    w.postMessage({ type: 'decide' });
  }
}

function draw() {
  if (!ctx || !canvas) return;
  ctx.fillStyle = '#1f2937';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  drawPlayers();
  updateInfoPanel();
  updateHistoryPanel();
}

function updateInfoPanel() {
  const infoPlayers = document.getElementById('info-players');
  const infoCoins = document.getElementById('info-coins');
  const infoTick = document.getElementById('info-tick');
  const infoRound = document.getElementById('info-round');
  const winnerDisplay = document.getElementById('winner-display');
  const winnerText = document.getElementById('winner-text');

  if (infoPlayers) infoPlayers.textContent = `Players: ${config.numPlayers}`;
  if (infoCoins) infoCoins.textContent = `Starting coins: ${config.startingCoins}`;
  if (infoTick) infoTick.textContent = `Tick: ${config.tickMs}ms`;
  if (infoRound) infoRound.textContent = `Round: ${state.roundNumber} / ${config.maxRounds}`;

  if (state.gameState === 'finished' && winnerDisplay && winnerText) {
    const maxCoins = Math.max(...Object.values(state.coins));
    const winners = playerNames.filter(n => state.coins[n] === maxCoins);
    const text = winners.length === 1 ? `Winner: ${winners[0]} with ${maxCoins} coins!` : `Tie: ${winners.join(', ')} with ${maxCoins} coins each!`;
    winnerText.textContent = text;
    winnerDisplay.classList.remove('hidden');
  } else if (winnerDisplay) {
    winnerDisplay.classList.add('hidden');
  }
}

function drawPlayers() {
  if (!ctx) return;
  const centerX = canvas!.width * GAME_CONSTANTS.CANVAS_CENTER_X_OFFSET;
  const centerY = GAME_CONSTANTS.CANVAS_CENTER_Y;
  const radius = GAME_CONSTANTS.PLAYER_CIRCLE_RADIUS;
  const boxW = GAME_CONSTANTS.PLAYER_BOX_WIDTH;
  const boxH = GAME_CONSTANTS.PLAYER_BOX_HEIGHT;

  playerNames.forEach((name, i) => {
    const angle = (i / playerNames.length) * Math.PI * 2 - Math.PI / 2;
    const x = centerX + Math.cos(angle) * radius;
    const y = centerY + Math.sin(angle) * radius;

    ctx!.strokeStyle = '#60a5fa';
    ctx!.lineWidth = 2;
    ctx!.strokeRect(x - boxW / 2, y - boxH / 2, boxW, boxH);

    ctx!.fillStyle = '#f3f4f6';
    ctx!.font = 'bold 16px ui-sans-serif, system-ui';
    ctx!.textAlign = 'center';
    ctx!.textBaseline = 'middle';
    ctx!.fillText(name, x, y - 15);

    ctx!.font = '14px ui-sans-serif, system-ui';
    ctx!.fillStyle = '#10b981';
    ctx!.fillText(`${state.coins[name]} coins`, x, y + 5);

    if (state.lastDecisions && state.lastDecisions[name]) {
      ctx!.font = '12px ui-sans-serif, system-ui';
      ctx!.fillStyle = '#fbbf24';
      ctx!.fillText(state.lastDecisions[name], x, y + 22);
    }

    if (state.animating && state.lastDecisions && state.lastDecisions[name] === 'send') {
      const progress = state.animationFrame / GAME_CONSTANTS.ANIMATION_FRAMES;
      const coinX = x + (centerX - x) * progress;
      const coinY = y + (centerY - y) * progress;
      drawCoin(coinX, coinY);
    }
  });
}

function drawCoin(x: number, y: number) {
  if (!ctx) return;
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.arc(x, y, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function updateHistoryPanel() {
  const historyDisplay = document.getElementById('history-display') as HTMLTextAreaElement;
  if (!historyDisplay) return;

  let text = '';
  for (let i = state.history.length - 1; i >= 0; i--) {
    const r = state.history[i];
    text += `Round ${r.round}:\n`;
    for (const name of playerNames) {
      const sign = r.changes[name] > 0 ? '+' : '';
      text += `  ${name}: ${r.decisions[name]} ${sign}${r.changes[name]} (${r.coins[name]})\n`;
    }
    text += '\n';
  }
  historyDisplay.value = text;
}

function start() {
  if (state.gameState === 'running') return;
  state.gameState = 'running';
  ensureWorkers();
  if (interval !== null) return;
  interval = window.setInterval(() => {
    tick();
  }, config.tickMs);
  updateButtonStates();
}

function stop() {
  state.gameState = 'paused';
  if (interval !== null) {
    window.clearInterval(interval);
    interval = null;
  }
  updateButtonStates();
}

function reset() {
  stop();
  config = getConfig();
  initPlayers();
  state.roundNumber = 0;
  state.history = [];
  state.gameState = 'idle';
  state.lastDecisions = null;
  pending = {};
  for (const w of workers) {
    w.terminate();
  }
  workers = [];
  draw();
  updateButtonStates();
}

function openSettings() {
  const modal = document.getElementById('settings-modal');
  const coinsInput = document.getElementById('setting-coins') as HTMLInputElement;
  const tickInput = document.getElementById('setting-tick') as HTMLInputElement;
  const roundsInput = document.getElementById('setting-rounds') as HTMLInputElement;
  const playersInput = document.getElementById('setting-players') as HTMLInputElement;

  if (modal && coinsInput && tickInput && roundsInput && playersInput) {
    coinsInput.value = String(config.startingCoins);
    tickInput.value = String(config.tickMs);
    roundsInput.value = String(config.maxRounds);
    playersInput.value = String(config.numPlayers);
    modal.classList.remove('hidden');
  }
}

function closeSettings() {
  const modal = document.getElementById('settings-modal');
  if (modal) {
    modal.classList.add('hidden');
  }
}

function updateButtonStates() {
  const startBtn = document.getElementById('start') as HTMLButtonElement;
  const stopBtn = document.getElementById('stop') as HTMLButtonElement;
  const resetBtn = document.getElementById('reset') as HTMLButtonElement;
  const settingsBtn = document.getElementById('open-settings') as HTMLButtonElement;

  const isRunning = state.gameState === 'running';

  if (startBtn) startBtn.disabled = isRunning;
  if (stopBtn) stopBtn.disabled = !isRunning;
  if (resetBtn) resetBtn.disabled = isRunning;
  if (settingsBtn) settingsBtn.disabled = isRunning;
}

function saveSettings() {
  const coinsInput = document.getElementById('setting-coins') as HTMLInputElement;
  const tickInput = document.getElementById('setting-tick') as HTMLInputElement;
  const roundsInput = document.getElementById('setting-rounds') as HTMLInputElement;
  const playersInput = document.getElementById('setting-players') as HTMLInputElement;

  if (coinsInput && tickInput && roundsInput && playersInput) {
    const newConfig: Partial<AppConfig> = {
      startingCoins: Number(coinsInput.value),
      tickMs: Number(tickInput.value),
      maxRounds: Number(roundsInput.value),
      numPlayers: Number(playersInput.value),
    };
    updateConfig(newConfig);
    config = getConfig();
    closeSettings();
    reset();
  }
}

window.addEventListener('DOMContentLoaded', () => {
  canvas = document.getElementById(CANVAS_ID) as HTMLCanvasElement;
  ctx = canvas?.getContext('2d') || null;

  const startBtn = document.getElementById('start');
  const stopBtn = document.getElementById('stop');
  const resetBtn = document.getElementById('reset');
  const openBtn = document.getElementById('open-settings');
  const saveBtn = document.getElementById('settings-save');
  const cancelBtn = document.getElementById('settings-cancel');

  if (startBtn) startBtn.addEventListener('click', start);
  if (stopBtn) stopBtn.addEventListener('click', stop);
  if (resetBtn) resetBtn.addEventListener('click', reset);
  if (openBtn) openBtn.addEventListener('click', openSettings);
  if (saveBtn) saveBtn.addEventListener('click', saveSettings);
  if (cancelBtn) cancelBtn.addEventListener('click', closeSettings);

  initPlayers();
  draw();
  updateButtonStates();
});
