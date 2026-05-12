
const initialState = {
  screen: 'settings',
  settings: {
    rows: 4,
    cols: 4,
    difficulty: 'easy',
    playersCount: 1,
    player1Name: 'Player 1',
    player2Name: 'Player 2',
    totalRounds: 1
  },
  game: null,
  history: []
};

const EMOJIS = ['🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼', '🐨', '🐯', '🦁', '🐮', '🐷', '🐸', '🐵', '🐔', '🐧', '🐦', '🐤', '🦆', '🦅', '🦉', '🦇', '🐺', '🐗', '🐴', '🦄', '🐝', '🐛', '🦋', '🐌', '🐞', '🐜', '🦟', '🐢', '🐍', '🦎', '🦖', '🦕', '🐙', '🦑', '🦐', '🦞', '🦀', '🐡', '🐠', '🐟', '🐬', '🐳', '🐋', '🦈', '🐊', '🐅', '🐆', '🦓', '🦍', '🦧', '🐘', '🦛', '🦏', '🐪', '🐫', '🦒', '🦘', '🐃', '🐂', '🐄', '🐎', '🐖', '🐏', '🐑', '🦙', '🐐', '🦌', '🐕', '🐩', '🦮', '🐕‍🦺', '🐈', '🐈‍⬛', '🐓', '🦃', '🦚', '🦜', '🦢', '🦩', '🕊️', '🐇', '🦝', '🦨', '🦡', '🦦', '🦥', '🐁', '🐀', '🐿️', '🦔'];

// --- PURE LOGIC FUNCTIONS ---
const getDifficultyTime = (difficulty) => {
  switch (difficulty) {
    case 'hard': return 60;
    case 'normal': return 120;
    case 'easy': default: return 180;
  }
};

const shuffle = (array) => [...array].sort(() => 0.5 - Math.random());

const generateCards = (rows, cols) => {
  const pairsCount = Math.floor((rows * cols) / 2);
  const selectedEmojis = shuffle(EMOJIS).slice(0, pairsCount);
  const paired = [...selectedEmojis, ...selectedEmojis];

  const cards = shuffle(paired).map((emoji, index) => ({
    id: index,
    emoji,
    isFlipped: false,
    isMatched: false
  }));
  return cards;
};

const reducer = (state, action) => {
  switch (action.type) {
    case 'UPDATE_SETTINGS':
      return { ...state, settings: { ...state.settings, ...action.payload } };

    case 'RESET_SETTINGS':
      return { ...state, settings: initialState.settings };

    case 'START_GAME': {
      const { rows, cols, difficulty } = state.settings;
      const roundNum = action.payload?.roundNum || 1;
      return {
        ...state,
        screen: 'game',
        game: {
          cards: generateCards(rows, cols),
          flippedIds: [],
          matchedCount: 0,
          totalPairs: Math.floor((rows * cols) / 2),
          timeLeft: getDifficultyTime(difficulty),
          currentPlayer: 1,
          currentRound: roundNum,
          p1: { moves: 0, matches: 0, time: 0 },
          p2: { moves: 0, matches: 0, time: 0 },
          status: 'playing',
          startTime: Date.now()
        }
      };
    }

    case 'FLIP_CARD': {
      const { id } = action.payload;
      const { game } = state;
      if (!game || game.status !== 'playing') return state;
      if (game.flippedIds.includes(id)) return state;
      if (game.cards.find(c => c.id === id).isMatched) return state;
      if (game.flippedIds.length >= 2) return state;

      const newFlippedIds = [...game.flippedIds, id];
      const newCards = game.cards.map(card =>
        card.id === id ? { ...card, isFlipped: true } : card
      );

      const pKey = game.currentPlayer === 1 ? 'p1' : 'p2';
      const playerStats = { ...game[pKey], moves: game[pKey].moves + (newFlippedIds.length === 2 ? 1 : 0) };

      return {
        ...state,
        game: {
          ...game,
          cards: newCards,
          flippedIds: newFlippedIds,
          [pKey]: playerStats,
          status: newFlippedIds.length === 2 ? 'checking' : 'playing'
        }
      };
    }

    case 'CHECK_MATCH': {
      const { game } = state;
      if (!game || game.status !== 'checking') return state;

      const [id1, id2] = game.flippedIds;
      const card1 = game.cards.find(c => c.id === id1);
      const card2 = game.cards.find(c => c.id === id2);

      const isMatch = card1.emoji === card2.emoji;
      const pKey = game.currentPlayer === 1 ? 'p1' : 'p2';

      let newCards;
      let newMatchedCount = game.matchedCount;
      let nextPlayer = game.currentPlayer;
      let playerStats = { ...game[pKey] };

      if (isMatch) {
        newCards = game.cards.map(card =>
          (card.id === id1 || card.id === id2) ? { ...card, isMatched: true, isFlipped: true } : card
        );
        newMatchedCount += 1;
        playerStats.matches += 1;
      } else {
        newCards = game.cards.map(card =>
          (card.id === id1 || card.id === id2) ? { ...card, isFlipped: false } : card
        );
        if (state.settings.playersCount === 2) {
          nextPlayer = game.currentPlayer === 1 ? 2 : 1;
        }
      }

      const isRoundOver = newMatchedCount === game.totalPairs;

      return {
        ...state,
        game: {
          ...game,
          cards: newCards,
          flippedIds: [],
          matchedCount: newMatchedCount,
          currentPlayer: nextPlayer,
          [pKey]: playerStats,
          status: isRoundOver ? 'round_over' : 'playing'
        }
      };
    }

    case 'TICK': {
      const { game } = state;
      if (!game || game.status !== 'playing' && game.status !== 'checking') return state;
      if (game.timeLeft <= 0) return { ...state, game: { ...game, status: 'round_over' } };


      const pKey = game.currentPlayer === 1 ? 'p1' : 'p2';
      return {
        ...state,
        game: {
          ...game,
          timeLeft: game.timeLeft - 1,
          [pKey]: { ...game[pKey], time: game[pKey].time + 1 }
        }
      };
    }

    case 'FINISH_ROUND': {
      const { game, settings } = state;
      const roundHistoryItem = {
        round: game.currentRound,
        p1: game.p1,
        p2: game.p2,
        winner: settings.playersCount === 1 ? null : (game.p1.matches > game.p2.matches ? 1 : (game.p2.matches > game.p1.matches ? 2 : 'draw'))
      };

      const newHistory = [...state.history, roundHistoryItem];

      if (game.currentRound >= settings.totalRounds) {
        return { ...state, screen: 'stats', history: newHistory, game: null };
      } else {

        const timeLimits = { easy: 180, normal: 120, hard: 60 };
        return {
          ...state,
          history: newHistory,
          game: {
            cards: generateCards(settings.rows, settings.cols),
            flippedIds: [],
            matchedCount: 0,
            totalPairs: Math.floor((settings.rows * settings.cols) / 2),
            timeLeft: getDifficultyTime(settings.difficulty),
            currentPlayer: (game.currentRound % settings.playersCount) + 1,
            currentRound: game.currentRound + 1,
            p1: { moves: 0, matches: 0, time: 0 },
            p2: { moves: 0, matches: 0, time: 0 },
            status: 'playing',
            startTime: Date.now()
          }
        };
      }
    }

    case 'RESTART_GAME':
      return { ...state, history: [] };

    case 'GO_TO_SETTINGS':
      return { ...state, screen: 'settings', history: [], game: null };

    default:
      return state;
  }
};

let currentState = initialState;
let timerInterval = null;

const dispatch = (action) => {
  currentState = reducer(currentState, action);

  if (action.type === 'START_GAME' || action.type === 'FINISH_ROUND') {
    if (timerInterval) clearInterval(timerInterval);
    if (currentState.game) {
      timerInterval = setInterval(() => {
        dispatch({ type: 'TICK' });
      }, 1000);
    }
  }

  if (action.type === 'FLIP_CARD' && currentState.game.status === 'checking') {
    setTimeout(() => {
      dispatch({ type: 'CHECK_MATCH' });
    }, 1000);
  }

  if (action.type === 'TICK' && currentState.game.status === 'round_over') {
    clearInterval(timerInterval);
    setTimeout(() => {
      dispatch({ type: 'FINISH_ROUND' });
    }, 1500);
  }

  if (action.type === 'CHECK_MATCH' && currentState.game.status === 'round_over') {
    clearInterval(timerInterval);
    setTimeout(() => {
      dispatch({ type: 'FINISH_ROUND' });
    }, 1500);
  }

  render();
};

const formatTime = (seconds) => {
  const m = Math.floor(seconds / 60).toString().padStart(2, '0');
  const s = (seconds % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
};

const renderSettings = (state) => `
  <h1 class="title">Memory Pair Game</h1>
  <div class="panel">
    <h2>Game Settings</h2>
    <div class="settings-grid">
      <div class="form-group">
        <label>Board Rows (Min 4)</label>
        <input type="number" id="input-rows" min="4" max="8" value="${state.settings.rows}" onchange="window.updateSet('rows', this.value)">
      </div>
      <div class="form-group">
        <label>Board Columns (Min 4)</label>
        <input type="number" id="input-cols" min="4" max="8" value="${state.settings.cols}" onchange="window.updateSet('cols', this.value)">
      </div>
      <div class="form-group">
        <label>Difficulty</label>
        <select id="input-diff" onchange="window.updateSet('difficulty', this.value)">
          <option value="easy" ${state.settings.difficulty === 'easy' ? 'selected' : ''}>Easy (3 min)</option>
          <option value="normal" ${state.settings.difficulty === 'normal' ? 'selected' : ''}>Normal (2 min)</option>
          <option value="hard" ${state.settings.difficulty === 'hard' ? 'selected' : ''}>Hard (1 min)</option>
        </select>
      </div>
      <div class="form-group">
        <label>Total Rounds</label>
        <input type="number" id="input-rounds" min="1" max="10" value="${state.settings.totalRounds}" onchange="window.updateSet('totalRounds', this.value)">
      </div>
      <div class="form-group">
        <label>Players Count</label>
        <select id="input-players" onchange="window.updateSet('playersCount', this.value)">
          <option value="1" ${state.settings.playersCount === 1 ? 'selected' : ''}>1 Player</option>
          <option value="2" ${state.settings.playersCount === 2 ? 'selected' : ''}>2 Players</option>
        </select>
      </div>
      <div class="form-group">
        <label>Player 1 Name</label>
        <input type="text" id="input-p1" value="${state.settings.player1Name}" onchange="window.updateSet('player1Name', this.value)">
      </div>
      ${state.settings.playersCount === 2 ? `
      <div class="form-group">
        <label>Player 2 Name</label>
        <input type="text" id="input-p2" value="${state.settings.player2Name}" onchange="window.updateSet('player2Name', this.value)">
      </div>
      ` : ''}
    </div>
    <div class="buttons">
      <button class="secondary" onclick="window.dispatchAction({type: 'RESET_SETTINGS'})">Reset Default</button>
      <button onclick="window.dispatchAction({type: 'START_GAME'})">Start Game</button>
    </div>
  </div>
`;

const renderGame = (state) => {
  const { game, settings } = state;
  const currName = game.currentPlayer === 1 ? settings.player1Name : settings.player2Name;
  const pKey = game.currentPlayer === 1 ? 'p1' : 'p2';
  const gridStyle = `grid-template-columns: repeat(${settings.cols}, 1fr);`;

  return `
    <div class="game-header">
      <div class="stats-container">
        <div class="stat">
          <span class="stat-label">Round</span>
          <span class="stat-value">${game.currentRound} / ${settings.totalRounds}</span>
        </div>
        <div class="stat">
          <span class="stat-label">Player</span>
          <span class="stat-value" style="color: var(--primary)">${currName}</span>
        </div>
        <div class="stat">
          <span class="stat-label">Moves</span>
          <span class="stat-value">${game[pKey].moves}</span>
        </div>
      </div>
      <div class="timer ${game.timeLeft <= 10 ? 'warning' : ''}">
        ${formatTime(game.timeLeft)}
      </div>
    </div>
    
    <div class="board-container">
      <div class="board" style="${gridStyle}">
        ${game.cards.map(card => `
          <div class="card ${card.isFlipped ? 'flipped' : ''} ${card.isMatched ? 'matched' : ''}" 
               onclick="window.dispatchAction({type: 'FLIP_CARD', payload: {id: ${card.id}}})">
            <div class="card-inner">
              <div class="card-back"></div>
              <div class="card-front">${card.emoji}</div>
            </div>
          </div>
        `).join('')}
      </div>
    </div>
    
    <div class="buttons">
      <button class="secondary" onclick="window.dispatchAction({type: 'GO_TO_SETTINGS'})">Back to Settings</button>
      <button onclick="window.dispatchAction({type: 'START_GAME'})">Restart Round</button>
    </div>
  `;
};

const renderStats = (state) => {
  const { history, settings } = state;

  let overallWinnerHtml = '';
  if (settings.playersCount === 2) {
    let p1Wins = history.filter(h => h.winner === 1).length;
    let p2Wins = history.filter(h => h.winner === 2).length;
    let winnerText = p1Wins > p2Wins ? `${settings.player1Name} WINS!` : (p2Wins > p1Wins ? `${settings.player2Name} WINS!` : 'DRAW!');
    overallWinnerHtml = `
      <div class="winner-banner">
        <h2>${winnerText}</h2>
        <p>Score: ${settings.player1Name} (${p1Wins}) - ${settings.player2Name} (${p2Wins})</p>
      </div>
    `;
  } else {
    overallWinnerHtml = `
      <div class="winner-banner">
        <h2>Game Completed!</h2>
      </div>
    `;
  }

  return `
    <h1 class="title">Game Statistics</h1>
    <div class="panel">
      ${overallWinnerHtml}
      
      <table class="results-table">
        <thead>
          <tr>
            <th>Round</th>
            <th>${settings.player1Name} Moves (Time)</th>
            ${settings.playersCount === 2 ? `<th>${settings.player2Name} Moves (Time)</th>` : ''}
            ${settings.playersCount === 2 ? `<th>Round Winner</th>` : ''}
          </tr>
        </thead>
        <tbody>
          ${history.map(h => `
            <tr>
              <td>${h.round}</td>
              <td>${h.p1.moves} moves (${formatTime(h.p1.time)}) - ${h.p1.matches} pairs</td>
              ${settings.playersCount === 2 ? `<td>${h.p2.moves} moves (${formatTime(h.p2.time)}) - ${h.p2.matches} pairs</td>` : ''}
              ${settings.playersCount === 2 ? `<td>${h.winner === 1 ? settings.player1Name : (h.winner === 2 ? settings.player2Name : 'Draw')}</td>` : ''}
            </tr>
          `).join('')}
        </tbody>
      </table>
      
      <div class="buttons">
        <button onclick="window.dispatchAction({type: 'GO_TO_SETTINGS'})">Play Again</button>
      </div>
    </div>
  `;
};

const render = () => {
  const app = document.getElementById('app');
  if (!app) return;

  if (currentState.screen === 'settings') {
    app.innerHTML = renderSettings(currentState);
  } else if (currentState.screen === 'game') {
    app.innerHTML = renderGame(currentState);
  } else if (currentState.screen === 'stats') {
    app.innerHTML = renderStats(currentState);
  }
};

window.dispatchAction = dispatch;
window.updateSet = (key, value) => {
  let val = value;
  if (['rows', 'cols', 'totalRounds', 'playersCount'].includes(key)) {
    val = parseInt(value, 10);
    if ((key === 'rows' || key === 'cols') && val < 4) val = 4;
    if (key === 'totalRounds' && val < 1) val = 1;
  }
  dispatch({ type: 'UPDATE_SETTINGS', payload: { [key]: val } });
};

document.addEventListener('DOMContentLoaded', () => {
  render();
});
