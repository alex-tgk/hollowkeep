# Hollowkeep

Build a maze by day and defend your beacon at night. [Play Hollowkeep](https://alex-tgk.github.io/hollowkeep/).

The first run includes a guided lesson. Toggle **Show tutorial** on the title screen to skip or replay it.

## Run locally

Clone the repository with Git:

```sh
git clone https://github.com/alex-tgk/hollowkeep.git
cd hollowkeep
```

Open `index.html` in your browser to play. No dependencies or build step required.

If you prefer a local server, run this from the `hollowkeep` folder with Python 3:

```sh
python3 -m http.server 8765 --bind 127.0.0.1
```

Open [http://127.0.0.1:8765](http://127.0.0.1:8765). Press Ctrl+C in the terminal to stop the server.

## Develop

With Node.js 22+ installed, run `npm ci` once. Edit the simulation in
`src/simulation/`, then run `npm run build` and `npm test`. Use `npm run dev`
to rebuild on TypeScript changes. Commit the generated browser script and
updated `index.html` so direct play and GitHub Pages work without Node.js.

See the [roadmap](docs/ROADMAP.md) for current features, playtests, and future plans.
