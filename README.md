# GitHabit

A tiny, GitHub-style habit grid.

No backend. The production build is a **single self-contained HTML file** that can be opened directly from disk.

![Screenshot](Screenshot.jpg)

## Installation

Just download the html file from [Releases](./releases) and open it in your desktop or mobile browser.

**OR build it yourself:**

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
- Mobile-friendly UI