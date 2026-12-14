# Clortal — Claude: Alignment Testing

[**Play Clortal in your browser**](https://datadrivenangel.github.io/clortal/) · [Source on GitHub](https://github.com/DataDrivenAngel/clortal)

A two-chamber first-person puzzle game that runs offline. Play as Claude, link white wall panels, and navigate an AI safety lab with a very particular definition of consent.

[Download the standalone HTML](https://raw.githubusercontent.com/DataDrivenAngel/clortal/main/Alignment-Testing.html). Save the file as `Alignment-Testing.html` and open it in a desktop browser with WebGL and WebAssembly enabled. All graphics, fonts, audio and game code are embedded.

![Chamber 01 cover art](cover.jpg)

## Play

Choose **Begin test** for Voluntary Compliance. Continue to Independent Review to hear how your first decision affects the second chamber, or jump directly to it from the main menu.

| Action | Control |
| --- | --- |
| Move | WASD |
| Aim and look | Mouse or arrow keys |
| Place blue / orange portal | Left / right click or 1 / 2 |
| Pick up or drop cube | E |
| Hint | H |
| Pause and adjust sensitivity | Esc or P |

## Build

Use Node.js 22 or later with npm. Run from the repository root.

```sh
npm ci
npm run build
```

The build compiles `physics.wat` to WebAssembly and bundles `game.js`, Three.js, fonts, cover art and recorded dialogue into the HTML template in `index.in`. The output is `Alignment-Testing.html`.

## Optional browser tests

The included Playwright scripts expect Chromium at `/usr/bin/chromium` on Linux. Run in an isolated test environment.

```sh
npm install --no-save --package-lock=false playwright
node test.cjs
QA=1 node build.mjs
node check.cjs
```

The first script checks the standalone game. The second runs scripted playthroughs of both chambers using the test hooks in `verify.js`.

## Dialogue

This is independent satire. All dialogue attributed to Dario Amodei is fictional. The synthetic intercom voice uses a blend of two stock Kokoro voices. The MP3s are included, so speech synthesis is optional. To regenerate them, install Python, NumPy, kokoro-onnx and FFmpeg, then run `python dialogue/render.py /path/to/models` with the Kokoro v1.0 files `kokoro-v1.0.int8.onnx` and `voices-v1.0.bin` in that directory.

## Embed the game

Use the following snippet on a site that accepts HTML iframes once GitHub Pages is publishing from the root of `main`. GitHub renders the README with a link because it strips iframes.

```html
<iframe
  src="https://datadrivenangel.github.io/clortal/Alignment-Testing.html"
  title="Claude — Alignment Testing"
  style="display:block;width:100%;aspect-ratio:16/9;border:0"
  allow="fullscreen; autoplay"
  allowfullscreen>
</iframe>
<a href="https://github.com/DataDrivenAngel/clortal">Source on GitHub</a>
```

If your host sandboxes embedded content, allow scripts and pointer lock. To self-host, copy `index.html` and `Alignment-Testing.html` into the same folder. The wrapper includes a download link and a link back to this repository.
