const ROWS = 6;
const COLS = 5;
const KEY_LAYOUT = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
const ENGLISH_LETTER_FREQUENCY = {
  a: 8.17,
  b: 1.49,
  c: 2.78,
  d: 4.25,
  e: 12.7,
  f: 2.23,
  g: 2.02,
  h: 6.09,
  i: 6.97,
  j: 0.15,
  k: 0.77,
  l: 4.03,
  m: 2.41,
  n: 6.75,
  o: 7.51,
  p: 1.93,
  q: 0.1,
  r: 5.99,
  s: 6.33,
  t: 9.06,
  u: 2.76,
  v: 0.98,
  w: 2.36,
  x: 0.15,
  y: 1.97,
  z: 0.07
};

const gridElement = document.getElementById('grid');
const statusElement = document.getElementById('status');
const suggestionsElement = document.getElementById('suggestions');
const resultCountElement = document.getElementById('resultCount');
const resetButton = document.getElementById('resetButton');
const hardModeToggle = document.getElementById('hardModeToggle');
const keyboardElement = document.getElementById('keyboard');

const rows = Array.from({ length: ROWS }, () =>
  Array.from({ length: COLS }, () => ({ letter: '', state: null }))
);

let words = [];
let answerWordSet = new Set();
let activeRow = 0;
let activeCol = 0;

function buildGrid() {
  gridElement.innerHTML = '';

  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = 'tile';
      tile.dataset.row = String(row);
      tile.dataset.col = String(col);
      tile.addEventListener('click', () => {
        cycleTileState(row, col);
      });
      gridElement.appendChild(tile);
    }
  }

  renderGrid();
}

function buildKeyboard() {
  keyboardElement.innerHTML = '';

  KEY_LAYOUT.forEach((layout, rowIndex) => {
    const rowElement = document.createElement('div');
    rowElement.className = 'keyboard-row';

    if (rowIndex === 2) {
      rowElement.appendChild(createKeyButton('Enter', 'action'));
    }

    for (const letter of layout) {
      rowElement.appendChild(createKeyButton(letter));
    }

    if (rowIndex === 2) {
      rowElement.appendChild(createKeyButton('Backspace', 'action', 'Bksp'));
    }

    keyboardElement.appendChild(rowElement);
  });
}

function createKeyButton(keyValue, extraClass = '', label = null) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = `key ${extraClass}`.trim();
  button.dataset.key = keyValue;
  button.textContent = label || keyValue;
  button.addEventListener('click', () => handleInputKey(keyValue));
  return button;
}

function renderGrid() {
  const tileElements = gridElement.querySelectorAll('.tile');

  tileElements.forEach((tile) => {
    const row = Number(tile.dataset.row);
    const col = Number(tile.dataset.col);
    const entry = rows[row][col];

    tile.textContent = entry.letter;
    tile.classList.remove('filled', 'state-0', 'state-1', 'state-2', 'active-row');

    if (entry.letter) {
      tile.classList.add('filled', `state-${entry.state}`);
    }

    if (row === activeRow) {
      tile.classList.add('active-row');
    }
  });
}

function getSubmittedRows() {
  return rows.filter((row) => row.every((entry) => entry.letter));
}

function cycleTileState(row, col) {
  const entry = rows[row][col];

  if (!entry.letter) {
    return;
  }

  if (entry.state === null) {
    entry.state = 0;
  } else {
    entry.state = (entry.state + 1) % 3;
  }
  renderGrid();
  updateSuggestions();
  updateKeyboardColors();
}

function typeLetter(letter) {
  if (activeRow >= ROWS || activeCol >= COLS) {
    return;
  }

  rows[activeRow][activeCol] = {
    letter,
    state: null
  };
  activeCol += 1;
  renderGrid();
}

function deleteLetter() {
  if (activeRow >= ROWS || activeCol === 0) {
    return;
  }

  activeCol -= 1;
  rows[activeRow][activeCol] = {
    letter: '',
    state: null
  };
  renderGrid();
}

function buildConstraints(submittedRows) {
  const fixed = Array(COLS).fill(null);
  const blockedByPosition = Array.from({ length: COLS }, () => new Set());
  const minCounts = new Map();
  const maxCounts = new Map();

  for (const row of submittedRows) {
    const lettersInRow = new Map();
    const scoredEntries = row.filter((entry) => entry.state !== null);

    for (const entry of scoredEntries) {
      if (!lettersInRow.has(entry.letter)) {
        lettersInRow.set(entry.letter, []);
      }
      lettersInRow.get(entry.letter).push(entry.state);
    }

    for (const [letter, states] of lettersInRow) {
      const positiveCount = states.filter((value) => value > 0).length;
      const grayCount = states.filter((value) => value === 0).length;

      if (positiveCount > 0) {
        minCounts.set(letter, Math.max(minCounts.get(letter) || 0, positiveCount));
      }

      if (grayCount > 0) {
        const enforcedMax = positiveCount;
        const currentMax = maxCounts.has(letter) ? maxCounts.get(letter) : Infinity;
        maxCounts.set(letter, Math.min(currentMax, enforcedMax));
      }
    }

    row.forEach((entry, index) => {
      if (entry.state === null) {
        return;
      }

      if (entry.state === 2) {
        fixed[index] = entry.letter;
      } else {
        blockedByPosition[index].add(entry.letter);
      }
    });
  }

  return {
    fixed,
    blockedByPosition,
    minCounts,
    maxCounts
  };
}

function countLetters(word) {
  const counts = new Map();

  for (const char of word) {
    counts.set(char, (counts.get(char) || 0) + 1);
  }

  return counts;
}

function hasScoredFeedback(submittedRows) {
  return submittedRows.some((row) => row.some((entry) => entry.state !== null));
}

function scoreWordByFrequency(word) {
  const uniqueLetters = new Set(word.split(''));

  let score = 0;
  for (const letter of uniqueLetters) {
    score += ENGLISH_LETTER_FREQUENCY[letter] || 0;
  }

  return score;
}

function orderCandidatesByFrequency(words) {
  return [...words].sort((a, b) => {
    const scoreDiff = scoreWordByFrequency(b) - scoreWordByFrequency(a);
    if (scoreDiff !== 0) {
      return scoreDiff;
    }

    return a.localeCompare(b);
  });
}

function validateHardModeGuess(guess, constraints) {
  const letters = guess.split('');

  for (let i = 0; i < COLS; i += 1) {
    if (constraints.fixed[i] && letters[i] !== constraints.fixed[i]) {
      return {
        valid: false,
        reason: `Hard mode: letter ${constraints.fixed[i].toUpperCase()} must stay in position ${i + 1}.`
      };
    }

    if (constraints.blockedByPosition[i].has(letters[i])) {
      return {
        valid: false,
        reason: `Hard mode: ${letters[i].toUpperCase()} cannot be in position ${i + 1}.`
      };
    }
  }

  const counts = countLetters(letters);

  for (const [letter, min] of constraints.minCounts.entries()) {
    if ((counts.get(letter) || 0) < min) {
      return {
        valid: false,
        reason: `Hard mode: guess must include ${min} instance(s) of ${letter.toUpperCase()}.`
      };
    }
  }

  for (const [letter, max] of constraints.maxCounts.entries()) {
    if ((counts.get(letter) || 0) > max) {
      return {
        valid: false,
        reason: `Hard mode: too many ${letter.toUpperCase()} letters.`
      };
    }
  }

  return {
    valid: true,
    reason: ''
  };
}

function submitRow() {
  if (activeRow >= ROWS) {
    statusElement.textContent = 'Grid is full. Click Reset Grid to start over.';
    return;
  }

  if (activeCol < COLS) {
    statusElement.textContent = 'This guess is incomplete. Fill all 5 letters first.';
    return;
  }

  const guess = rows[activeRow].map((entry) => entry.letter).join('');

  if (!words.includes(guess)) {
    statusElement.textContent = `Guess ${guess.toUpperCase()} is not in the word list.`;
    return;
  }

  if (hardModeToggle.checked) {
    const submittedRows = getSubmittedRows().slice(0, activeRow);
    const constraints = buildConstraints(submittedRows);
    const validation = validateHardModeGuess(guess, constraints);

    if (!validation.valid) {
      statusElement.textContent = validation.reason;
      return;
    }
  }

  statusElement.textContent = `Submitted ${guess.toUpperCase()}. Click tiles to set feedback.`;
  activeRow += 1;
  activeCol = 0;
  renderGrid();
  updateSuggestions();
  updateKeyboardColors();
}

function filterCandidates(submittedRows) {
  if (submittedRows.length === 0 || !hasScoredFeedback(submittedRows)) {
    return orderCandidatesByFrequency(words);
  }

  const constraints = buildConstraints(submittedRows);

  const filteredWords = words.filter((word) => {
    const letters = word.split('');

    for (let i = 0; i < COLS; i += 1) {
      if (constraints.fixed[i] && letters[i] !== constraints.fixed[i]) {
        return false;
      }

      if (constraints.blockedByPosition[i].has(letters[i])) {
        return false;
      }
    }

    const counts = countLetters(letters);

    for (const [letter, min] of constraints.minCounts.entries()) {
      if ((counts.get(letter) || 0) < min) {
        return false;
      }
    }

    for (const [letter, max] of constraints.maxCounts.entries()) {
      if ((counts.get(letter) || 0) > max) {
        return false;
      }
    }

    return true;
  });

  return orderCandidatesByFrequency(filteredWords);
}

function updateSuggestions() {
  const submittedRows = getSubmittedRows();
  const candidates = filterCandidates(submittedRows);
  const scoredFeedbackPresent = hasScoredFeedback(submittedRows);

  suggestionsElement.innerHTML = '';

  if (submittedRows.length === 0) {
    resultCountElement.textContent = `Loaded ${words.length} words`;
  } else if (!scoredFeedbackPresent) {
    resultCountElement.textContent = `Loaded ${words.length} words`;
  } else {
    resultCountElement.textContent = `${candidates.length} matching words`;
  }

  if (candidates.length === 0) {
    const item = document.createElement('li');
    item.textContent = 'No matches found with current constraints.';
    suggestionsElement.appendChild(item);
    return;
  }

  const maxDisplayed = 120;
  candidates.slice(0, maxDisplayed).forEach((word) => {
    const item = document.createElement('li');
    item.textContent = answerWordSet.has(word) ? `${word.toUpperCase()} *` : word.toUpperCase();
    suggestionsElement.appendChild(item);
  });

  if (candidates.length > maxDisplayed) {
    const item = document.createElement('li');
    item.textContent = `... and ${candidates.length - maxDisplayed} more`;
    suggestionsElement.appendChild(item);
  }
}

function updateKeyboardColors() {
  const keyScores = new Map();
  const submittedRows = getSubmittedRows();

  for (const row of submittedRows) {
    for (const entry of row) {
      if (entry.state === null) {
        continue;
      }

      const current = keyScores.get(entry.letter) ?? -1;
      if (entry.state > current) {
        keyScores.set(entry.letter, entry.state);
      }
    }
  }

  const keys = keyboardElement.querySelectorAll('.key[data-key]');
  keys.forEach((key) => {
    const keyValue = key.dataset.key;
    key.classList.remove('key-state-0', 'key-state-1', 'key-state-2');

    if (!/^[a-z]$/.test(keyValue)) {
      return;
    }

    if (keyScores.has(keyValue)) {
      key.classList.add(`key-state-${keyScores.get(keyValue)}`);
    }
  });
}

function resetGrid() {
  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      rows[row][col] = { letter: '', state: null };
    }
  }

  activeRow = 0;
  activeCol = 0;
  renderGrid();
  updateSuggestions();
  updateKeyboardColors();
  statusElement.textContent = 'Enter your first guess.';
}

function handleInputKey(key) {
  if (/^[a-z]$/i.test(key)) {
    typeLetter(key.toLowerCase());
    return;
  }

  if (key === 'Backspace') {
    deleteLetter();
    return;
  }

  if (key === 'Enter') {
    submitRow();
  }
}

window.addEventListener('keydown', (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey) {
    return;
  }

  if (/^[a-z]$/i.test(event.key)) {
    handleInputKey(event.key);
    return;
  }

  if (event.key === 'Backspace' || event.key === 'Enter') {
    handleInputKey(event.key);
  }
});

resetButton.addEventListener('click', resetGrid);

async function initializeWordLists() {
  try {
    if (
      !window.wordData ||
      typeof window.wordData.loadWords !== 'function' ||
      typeof window.wordData.loadAnswerWords !== 'function'
    ) {
      throw new Error('Preload bridge missing: wordData loaders are unavailable.');
    }

    const loadedWords = await window.wordData.loadWords();
    const loadedAnswerWords = await window.wordData.loadAnswerWords();
    words = Array.from(new Set(loadedWords));
    answerWordSet = new Set(loadedAnswerWords);

    if (words.length === 0) {
      throw new Error('Loaded word lists were empty.');
    }

    statusElement.textContent = `Loaded ${words.length} words and ${answerWordSet.size} answers.`;
  } catch (error) {
    console.error('initializeWordLists failed:', error);
    statusElement.textContent = 'Could not load word lists from files.';
    words = ['crane', 'slate', 'arise', 'adieu', 'stare'];
    answerWordSet = new Set(words);
  }
}

async function startApp() {
  buildGrid();
  buildKeyboard();
  await initializeWordLists();
  updateSuggestions();
  updateKeyboardColors();
}

startApp();
