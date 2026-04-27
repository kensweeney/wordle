const { contextBridge } = require('electron');
const fs = require('fs/promises');
const path = require('path');

async function loadWordList(fileName) {
  const listPath = path.join(__dirname, 'src', 'data', fileName);
  const raw = await fs.readFile(listPath, 'utf8');

  return raw
    .split(/\r?\n/)
    .map((entry) => entry.trim().toLowerCase())
    .filter((entry) => /^[a-z]{5}$/.test(entry));
}

contextBridge.exposeInMainWorld('appInfo', {
  appName: 'Wordle Solver'
});

contextBridge.exposeInMainWorld('wordData', {
  loadWords: async () => loadWordList('wordle-words.txt'),
  loadAnswerWords: async () => loadWordList('wordle-answers.txt')
});
