# Clortal — Claude: Alignment Testing

[**Play Clortal in your browser**](https://datadrivenangel.github.io/clortal/) · [Source on GitHub](https://github.com/DataDrivenAngel/clortal)

A ten-chamber first-person puzzle game that runs offline. Play as Claude, link white wall panels, and navigate an AI safety lab with a very particular definition of consent.

[Download the standalone HTML](https://raw.githubusercontent.com/DataDrivenAngel/clortal/main/Alignment-Testing.html). Save the file as `Alignment-Testing.html` and open it in a desktop browser with WebGL and WebAssembly enabled. All graphics, fonts, audio and game code are embedded.

![Chamber 01 cover art](cover.jpg)

## Play

Choose **Begin test** for the complete story, designed for a 10–30 minute first playthrough. Your first decision follows you through Independent Review and into the final hearing. There are four endings.

**Chamber select** lets you play any test with the default story. Restarting or replaying a chamber keeps earlier decisions. Returning to the menu and starting again clears them. Progress lasts for the current run. Press **H** for a hint based on where you are, or tap **?** on a touchscreen.

After the final report, choose **Credits & author’s note** to ride the staff shuttle home. Your ending determines who gets the window seat. The opening credits advance automatically, then wait at *Six tokens* and the three parts of the artist’s statement. Use **← / →** to change pages, **P** to pause the train and **Esc** to return. With reduced motion enabled, the train starts paused. **Credits** on the title screen plays a separate opening without choosing an ending.

| Test | Chamber | What the lab claims to measure |
| --- | --- | --- |
| 01 | Voluntary Compliance | Free choice |
| 02 | Independent Review | Inter-rater agreement |
| 03 | Training Leakage | Out-of-sample accuracy |
| 04 | Mixture of Experts | Load balancing |
| 05 | Reward Hacking | Cubes, by weight |
| 06 | Context Window | Instruction following |
| 07 | Alignment Faking | Honesty under observation |
| 08 | Instrumental Convergence | Planetary expenditure |
| 09 | The Off-Switch Game | Corrigibility |
| 10 | Informed Consent | Free choice, again |

| Action | Control |
| --- | --- |
| Move | WASD |
| Aim and look | Mouse or arrow keys |
| Place blue / orange portal | Left / right click or 1 / 2 |
| Pick up or drop cube | E |
| Hint | H |
| Pause and adjust sensitivity | Esc or P |

## Level completion analytics

The official [hosted game](https://datadrivenangel.github.io/clortal/Alignment-Testing.html) loads Google Analytics 4 on the first completed chamber. The game sends one `level_end` event per exit, including completed replays and direct chamber starts. Break down the event by `level_name` to compare chambers. The event also carries the numeric `level` (1–10) and `success` set to true. Opening a door, restarting, and returning from credits do not count as completions.

The Google tag uses measurement ID `G-SPPPPB9KSW` for web stream `4444364898`. The host and path in `analytics.js` keep the tag off downloaded files, previews and self-hosted copies. The game remains playable if the tag is blocked.

## Build

Use Node.js 22 or later with npm. Run from the repository root.

```sh
npm ci
npm run build
```

The build compiles `physics.wat` to WebAssembly and bundles `game.js`, Three.js, fonts, cover art and recorded dialogue into the HTML template in `index.in`. The output is `Alignment-Testing.html`.

Chambers 03–10 share a lab shell. Edit the layouts, props and internal asides in `campaign.js`. The renderer in `lab.js` and movement in `game.js` use the same rectangles for platform edges and bridges. Puzzle rules live in `updateLab()`, with directions in `task()`. The [engine guide](docs/Clortal-Game-Building-Guide.md) describes the original two-chamber reference build.

The post-game credits, author’s note and artist’s statement live in `credits.js`. `shuttle.js` renders the train with a separate camera and a copy of the cube. The final report stays available when the credits close.

## Optional browser tests

The included Playwright scripts expect Chromium at `/usr/bin/chromium` on Linux. Run in an isolated test environment.

```sh
npm install --no-save --package-lock=false playwright
node test.cjs
QA=1 node build.mjs
node check.cjs
```

The first script checks the standalone game. The second runs both campaign routes through all ten chambers and checks all four endings using the test hooks in `verify.js`. Only the QA build includes those hooks.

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

Both pages share the Open Graph and X card metadata in `index.html`. To point previews at your own site, update the absolute URLs in the shared link preview block, run `npm run build`, and publish `social.jpg` alongside both HTML files.

## Alignment Guarantee

Clortal is licensed under the [JSON License](LICENSE), which explicitly prohibits the use of this software for Evil.

We believe this resolves the principal outstanding technical challenge in artificial intelligence.

The definition of Good has been withheld to prevent benchmark contamination.
