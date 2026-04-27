# Wordle Solver

An Electron desktop app that helps narrow down Wordle candidates as you enter guesses and apply feedback.

## Features

- Keyboard input for 5-letter guesses
- Click each tile to cycle feedback states:
  - Gray: letter is not in the word
  - Amber: letter is in the word but in the wrong position
  - Green: letter is in the correct position
- On-screen keyboard with color feedback
- Hard mode validation
- Candidate ranking based on English letter frequency
- Official answer list highlighting with `*`

## Word Lists

The app uses:

- `src/data/wordle-words.txt` as the full searchable word list
- `src/data/wordle-answers.txt` as the official answer lookup list

Words shown in the Possible Answers panel with `*` are present in the official answer list.

## Project Structure

- `main.js` - Electron main process and window creation
- `preload.js` - Safe bridge for loading local word list files
- `src/index.html` - App markup
- `src/styles.css` - App styling
- `src/renderer.js` - Solver logic and UI behavior

## Requirements

- Node.js
- npm

## Install

```bash
npm install
```

On Windows PowerShell, if `npm` is blocked by execution policy, use:

```bash
npm.cmd install
```

## Run

```bash
npm start
```

On Windows PowerShell, you can also use:

```bash
npm.cmd start
```

## How To Use

1. Type a 5-letter guess.
2. Press Enter to submit the row.
3. Click each tile to set its feedback.
4. Review the Possible Answers list.
5. Continue until the word is solved.

## Hard Mode

When Hard mode is enabled, each new guess must follow the clues already discovered:

- Green letters must stay in place
- Known letters must still be used
- Blocked positions cannot be reused for those letters
- Known letter counts are enforced when possible

## Notes

- The app loads word files from disk using Electron preload APIs.
- If word list loading fails, a small fallback list is used so the app still runs.

## GitHub

Repository:

- https://github.com/kensweeney/wordle.git
