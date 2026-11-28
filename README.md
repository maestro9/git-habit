# GitHabit

A tiny, GitHub-style habit grid.

No backend. The production build is a **single self-contained HTML file** that can be opened directly from disk.

## Installation

Pre-requisites: Node.js

```bash
npm install
npm build
```

After running the commands, open `dist/index.html` in any browser — no server required.

## Features

- Calendar heatmap cards
- Timeframe picker
- Dark/light theme
- Data is kept locally in `localStorage` (and can be exported for safekeeping)
