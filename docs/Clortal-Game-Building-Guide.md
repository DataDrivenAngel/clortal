# Building a small 3D browser game

**A field guide for developers and coding agents, using Clortal as a working example**

[Play Clortal](https://datadrivenangel.github.io/clortal/) · [Browse the reference version](https://github.com/DataDrivenAngel/clortal/tree/cff4bc66d29f33a620c2aa00d47a4305ff38440d) · [Inspect the game code](https://github.com/DataDrivenAngel/clortal/blob/cff4bc66d29f33a620c2aa00d47a4305ff38440d/game.js)

Clortal is a first-person puzzle game delivered as one offline HTML file. It has two chambers, a choice that carries between them, live portal views and 18 spoken clips. The reference build weighs 2,585,586 bytes, about 2.47 MiB.

**Build one complete room first.** A player should be able to understand the goal, perform the central action, see its consequences, recover from failure and finish with the sound off. Once that works, add atmosphere and design a second room that changes what the action means.

### Choose a starting point

- **Planning a new game?** Copy the [project brief](#1-write-the-brief-before-the-code) and follow the [build order](#build-order-and-acceptance-tests).
- **Working on the engine?** Start with [controls](#4-keep-movement-camera-and-aim-consistent), [simulation](#5-separate-simulation-time-from-drawing), [rendering](#6-render-the-world-economically) or [portal math](#7-make-portals-predict-traversal).
- **Adding content?** See [puzzle state](#8-design-puzzle-state-that-survives-mistakes) and [dialogue](#9-give-audio-its-own-clock).
- **Shipping or handing off?** Use the [packaging notes](#10-package-and-distribute), [release checklist](#release-checklist), [troubleshooting table](#troubleshooting) and [agent prompt](#reusable-instruction-for-a-future-coding-agent).

## 1. Write the brief before the code

Copy this block into the next project. Fill it out in player-facing language.

```text
Working title and setting:
The player can:
The world changes when:
The first room teaches:
The second room changes:
The player knows they succeeded because:
A mistake is recoverable by:
One optional choice and its later consequence:
Target devices, controls and accessibility needs:
Package size and performance targets:
Deliverables, test routes and hosting destination:
Features deliberately left for later:
```

### Worked example — puzzle spoilers

| Design question | Chamber 01 · Voluntary Compliance | Chamber 02 · Independent Review |
| --- | --- | --- |
| What does the player learn? | Two marked walls can become one passage. | The same passage can carry a signal. |
| What must change? | Bring a cube across a pit and place it on a pressure pad. | Power the middle relay and connect it to both voting boards in turn. |
| What makes the rule legible? | The pad and door lights change together. | A green beam, segmented meters and a percentage show progress. |
| What survives a change? | Taking the cube back after unlocking the exit enables a rescue route. | A completed vote persists. Breaking a link early erases partial progress. |
| How does the story respond? | The final line depends on whether the cube leaves with you. | The earlier choice changes the opening and closing dialogue. |

For a different game, keep the teaching sequence and invent a new rule. A museum puzzle could teach players to rotate a mirror to reveal a hidden label. The next room could ask them to route the reflection to two sensors before the lights go out.

## 2. Run the reference project

Use Node.js 22 or later and npm. To reproduce the version described here, start in a fresh directory.

```sh
git clone https://github.com/DataDrivenAngel/clortal.git
cd clortal
git switch --detach cff4bc66d29f33a620c2aa00d47a4305ff38440d
npm ci
npm run build
```

Open `Alignment-Testing.html` in a WebGL-capable browser. For a local iframe test, run `python3 -m http.server 3000 --bind 127.0.0.1` from the repository and visit <http://127.0.0.1:3000/>. Create a working branch with `git switch -c my-game` before editing the pinned version.

| File | What to change there |
| --- | --- |
| `game.js` | Three.js scenes, player input, simulation, room rules, portals, audio and HUD updates |
| `index.in` | Game HTML template, CSS, menus, reticle, captions and touch controls |
| `physics.wat` | Small WebAssembly functions for movement, falling and pad detection |
| `dialogue/lines.json`, `dialogue/*.mp3` | Caption text and matching prerecorded speech |
| `dialogue/render.py` | Optional offline speech generation and audio processing |
| `cover.jpg` | Title-screen artwork |
| `build.mjs`, `package.json`, `package-lock.json` | Build steps, asset embedding and dependency versions |
| `test.cjs`, `check.cjs`, `verify.js` | Browser smoke tests and scripted gameplay checks |
| `index.html` | Hosting page with the playable iframe, download and repository links |
| `Alignment-Testing.html` | Generated release artifact. Rebuild it after changing source. |

## 3. Choose the smallest useful engine

Clortal uses a custom game loop. Three.js supplies the scene graph, cameras, materials, geometry and renderer. WebGL is the browser interface to the GPU. GLSL is the language used for the custom portal shaders. JavaScript owns most game behavior, including which actions count as a solution.

```text
Mouse, keyboard, touch
         |
         v
Input state -> simulation steps <-> small WASM math functions
                    |
                    +-> puzzle state -> objectives, sound, captions
                    |
                    +-> world transforms and camera
                                 |
                     offscreen portal views
                                 |
                     main scene -> handheld overlay
                                 |
                        WebGL canvas + HTML HUD
```

This arrangement works well for a few rooms with predictable surfaces and a small set of interactions. If the design depends on stacked objects, sloped terrain, articulated characters, a large content team or networked play, budget for a physics library, authoring tools or a general-purpose game engine early.

### Build order and acceptance tests

| Stage | Implement | Move on when… |
| --- | --- | --- |
| 1. Block out one room | Floor, landmarks, spawn, exit, camera and a pit | A new player can orient themselves and recover from falling. |
| 2. Implement the central action | Valid targets, visual feedback and the smallest useful state change | Aiming and interacting work from several angles. |
| 3. Close the loop | One puzzle, restart, win condition and a hint | A fresh session can reach the end without developer shortcuts. |
| 4. Add the signature visual | Portal preview, reflection or other effect that explains the rule | The preview predicts what happens when the player acts. |
| 5. Build the second room | One variation, one remembered choice and a direct launch option | Both campaign progression and direct launch work. |
| 6. Finish the release | Materials, audio, accessibility, packaging and embedding | The shipped file passes the same routes as the development build. |

## 4. Keep movement, camera and aim consistent

Three.js uses a right-handed coordinate system. In this game, Y points up and the camera looks down local negative Z. Store yaw and pitch in radians. Use yaw for horizontal walking, and use both angles for viewing and aiming. Normalize diagonal input so pressing two keys cannot increase top speed.

**One source of truth for aim.** Keep the reticle at the center of the viewport. Derive the interaction ray from the same eye position and rotation as the rendered camera. If the view bobs, include that offset in the ray origin too. The handheld device is a visual overlay.

```js
// Adapted from game.js. T is the Three.js namespace.
const rotation = new T.Euler(pitch, yaw, 0, 'YXZ')
camera.position.copy(eye())
camera.rotation.copy(rotation)
const ray = new T.Ray(
  camera.position.clone(),
  new T.Vector3(0, 0, -1).applyEuler(rotation)
)
```

Request pointer lock from a player gesture. Try raw movement where supported, then ordinary pointer lock. Apply each mouse delta once at the chosen sensitivity. Clortal defaults to 0.00235 radians per movement unit at 100%. Multiplying mouse displacement by frame time makes sensitivity depend on frame rate. Keyboard turning, by contrast, is an angular speed and does need elapsed time.

Pause when capture is lost, clear held keys on blur, and release the pointer in menus. Support arrow-key turning when capture is unavailable. On touch devices, give movement and camera gestures separate pointer IDs so the player can walk and look simultaneously.

**Aiming test.** Move the mouse a known distance, stop for 30 frames, then reverse the movement. Check for drift, reticle motion and a mismatch between the highlighted target and the selected one. Repeat at different aspect ratios and inside the iframe.

## 5. Separate simulation time from drawing

Use `requestAnimationFrame` for presentation. The reference loop caps elapsed time at 110 ms and divides it into equal steps of at most 25 ms. It draws once after all updates. This is a variable, subdivided timestep. A very long stall intentionally loses simulation time.

```js
// Simplified loop for a new project. All simulation times are seconds.
let previous
function frame(now) {
  const elapsed = previous === undefined ? 0 : (now - previous) / 1000
  previous = now
  if (playing) {
    const span = Math.min(elapsed, 0.11)
    const count = Math.max(1, Math.ceil(span / 0.025))
    for (let i = 0; i < count && playing; i++) update(span / count)
    draw()
  }
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
```

In Clortal, `update()` reads a shared `dt`. It advances movement, checks portal traversal, resolves falling and carried objects, evaluates the puzzle, updates the camera and refreshes the HUD. Keep one-shot events such as a door chime tied to a state transition. Playing them every update produces a burst of overlapping sounds.

### Where WebAssembly fits

The reference WASM module compiles from text with `wat2wasm` and occupies just 213 bytes. Its three exports are small enough to understand independently.

| Export | Behavior |
| --- | --- |
| `step` | Integrate one coordinate and clamp it to the room boundary. |
| `fall` | Update vertical speed first, then height. Land at the supplied base when supported. |
| `onPad` | Test squared horizontal distance against the pad threshold. |

Gravity is 17 game units per second squared. Each step computes `v = v - 17 * dt`, then `y = y + v * dt`. JavaScript decides where floors exist, when to respawn and whether the player is carrying the cube.

**Watch the interface when extending this code.** The original WASM assumes a pit centered on Z and a pad at (3, 5). The JavaScript adapter passes 2 or 0 for floor support and translates pad coordinates. For new levels, prefer explicit parameters such as `groundHeight`, `supported`, `padCenter` and `radiusSquared`. A new project can start with JavaScript math and move measured bottlenecks to WASM later.

## 6. Render the world economically

A mesh combines geometry and a material. The GPU's vertex shader transforms vertices into clip space. Rasterization determines which screen samples a triangle covers. The fragment shader computes their color, and depth testing resolves visible surfaces. Three.js handles most of these steps for standard materials.

| Visual goal | Reference technique | Practical constraint |
| --- | --- | --- |
| Modular architecture | Planes, boxes, cylinders, rounded boxes and torus rings | Keep decorative seams separate from collision rules. |
| Surface detail | Draw concrete noise, bolts, signage and stripes into canvas textures | Generate once and reuse. Seed randomness for reproducible screenshot tests. |
| Legible lighting | Hemisphere and directional lights, local point lights, Lambert and Phong materials | Each extra light adds work across rendered views. |
| Grounding and atmosphere | Radial contact shadows, additive glow sprites, translucent shafts, point particles and fog | Contact shadows and floor streaks approximate lighting and reflections. |
| Fewer draw calls | Merge opaque meshes sharing a material after baking their transforms | Keep doors, moving pieces and independently changing indicators separate. |
| Readable handheld model | Separate camera and scene, clear depth, then render over the world | Keep the device out of the puzzle's sightline. |

At 60 Hz the total frame budget is roughly **16.7 ms**. Measure it on target hardware. Clortal caps the renderer pixel ratio at the smallest of device pixel ratio, 1.4, 1650 / viewport width and 1150 / viewport height. Start performance investigations by comparing zero, one and two visible portals at the same output size.

For multi-pass profiling, set `renderer.info.autoReset = false`, reset the counters once before drawing and inspect `renderer.info.render.calls` after the final pass. Otherwise the last overlay can hide the cost of the world. Record frame times separately. Draw-call counts alone cannot tell you whether a scene meets its frame budget.

## 7. Make portals predict traversal

**Use one transform for both the view and the player.** Clortal restricts placement to upright LINK panels. Each socket has a world position, a facing angle around Y and an outward normal. The targeting code intersects the aim ray with each panel plane, checks local bounds and chooses the nearest valid forward hit. Add an occlusion test if future rooms place solid walls in front of sockets.

For upright portals, subtract the source center, rotate by the difference in facing plus a half turn, and add the destination center.

```js
function mapPoint(point, src, dst) {
  return point.clone()
    .sub(src.pos)
    .applyAxisAngle(new T.Vector3(0, 1, 0), dst.a - src.a + Math.PI)
    .add(dst.pos)
}
```

The half turn changes an approach into an outward-facing exit. Apply the same angular difference to camera yaw. For a direction or velocity, apply only the rotation.

### Draw a linked pair

1. Allocate a reusable render target for each portal. The reference uses 664 × 394 pixels apiece.
2. Hide both portal faces during offscreen draws to prevent drawing a texture into itself. Skip entrances outside the main camera's frustum.
3. Copy the main camera's projection and map its position and orientation through the pair.
4. Clip geometry behind the destination plane. Temporarily hide the destination's glow sprites if they obstruct the view.
5. Render the room through that virtual camera into the entrance's texture. Repeat for the other visible entrance.
6. Restore visibility, disable clipping and return to the canvas with `renderer.setRenderTarget(null)`.
7. Draw the main world and, when visible, the handheld overlay. With both portals visible this can total four scene renders per frame.

The portal fragment shader obtains screen coordinates from the projected vertex position. This makes the view move with the observer. Ordinary static mesh UVs would make the opening look like a flat video screen.

```glsl
// coord is the clip-space position passed from the vertex shader.
vec2 screenUV = coord.xy / coord.w * 0.5 + 0.5;
vec3 destination = texture2D(picture, screenUV).rgb;
```

### Cross the threshold

Check that the player is close, inside the aperture and moving toward the surface. Map the player, rotate the heading and place them clear of the exit. Clortal uses a proximity test and an outward offset. For faster movement, detect a signed-distance crossing between the previous and current positions and test the intersection point.

The reference has one level of portal rendering. The carried cube shrinks near a link to avoid clipping. Floor and ceiling portals would require full 3D transforms, a policy for gravity and camera roll, and new collision tests. For partial object traversal, render clipped copies on both sides. For recursion, start with a small depth limit and a measured rendering budget.

## 8. Design puzzle state that survives mistakes

Keep the logical rule, the visible effect and the spoken explanation separate. In Chamber 02 the beam follows predefined links. The puzzle checks whether the powered middle socket connects to a board. The beam mesh displays that decision. This works because every valid route is known in advance.

```js
// One receiver. Re-evaluate every simulation step.
if (board.charge < 1) {
  const receiving = powered && connectedToRelay(board)
  board.charge = receiving ? Math.min(1, board.charge + dt / 2.5) : 0
  if (board.charge === 1) announceVote(board)
}
const exitOpen = boards.every(b => b.charge === 1)
```

Check the boundary deliberately. A disconnect at 2.4 seconds resets progress. Once a board reaches 100%, it remains approved while the player reroutes the link. If players can rotate mirrors or block beams in a future game, trace the beam through geometry and derive the receiver state from actual intersections.

**Reset contract.** List what survives a fall, chamber restart, next chamber and new campaign. For Clortal, a fall restores the player and replaces a carried cube. Restart clears local portal links and votes. Advancing carries the rescue decision. Direct launch of Chamber 02 uses the default story branch. There is no saved campaign across browser sessions.

Before adding a third chamber, consider moving layouts into data. This example is a proposed schema, not a format the current game loads.

```json
{
  "id": "review",
  "spawn": [4.1, 1.65, 10.27],
  "platformZ": [[-11, -6], [-2.5, 2.5], [6, 11]],
  "relay": "B",
  "receivers": ["A", "C"],
  "chargeSeconds": 2.5,
  "keepCompletedVotes": true
}
```

Derive floor geometry and support tests from the same platform list. Validate spawn locations, receiver IDs and exit reachability when loading a room.

## 9. Give audio its own clock

Start or resume the Web Audio context from a click or tap. Route speech, ambient oscillators and effects through a master gain so mute affects everything. Assign each spoken line a stable ID shared by its caption and MP3.

Clortal generates speech offline with Kokoro v1.0, blending 57% `am_michael` and 43% `am_puck`. FFmpeg applies a 160 Hz high-pass, a 5.9 kHz low-pass, presence EQ, short echoes and loudness normalization. The result is a mono 24 kHz MP3. The browser only decodes and plays it. The intercom dialogue is fictional satire, and Claude's internal thoughts appear as text.

To add a line, edit `dialogue/lines.json`, provide a matching MP3 and call `say(id)` at the relevant transition. To generate missing clips, install Python, NumPy, kokoro-onnx and FFmpeg. Put `kokoro-v1.0.int8.onnx` and `voices-v1.0.bin` in one model directory, then run the following from the repository root.

```sh
python dialogue/render.py /path/to/models --missing
npm run build
```

The flag skips existing recordings even when their text has changed. Omit it to regenerate the full set. Review changed clips and update the clip-count assertion in `verify.js` when the number changes. Check voice, artwork, font and library licenses for each new release.

For speech timing, use the scheduled start time plus the decoded duration and a short reading margin. Suspend the context on pause. Stop old sources on restart and ignore any earlier decoding promise that resolves late. Keep cues visible if audio decoding fails. Verify that the player can finish while muted.

## 10. Package and distribute

`npm run build` compiles the WAT module with WABT, then runs `build.mjs`. The script uses esbuild to bundle the game and Three.js. It embeds the WASM, voice clips, fonts and cover as Base64 data, inserts the script into `index.in` and retains the library and font licenses.

Base64 adds roughly one third to raw binary size. Decoded textures and sound buffers can use much more memory than the download suggests. For a larger game, measure startup time and memory before deciding whether to keep one file or load assets by chamber.

### Three delivery paths

- **Offline.** Distribute `Alignment-Testing.html`. Test the downloaded copy with networking disabled. A browser that blocks local files may require a local HTTP server.
- **Hosted.** Serve `index.html` alongside `Alignment-Testing.html`. The wrapper supplies the playable iframe and links. Clortal uses GitHub Pages from the root of `main` with `.nojekyll`. Replace the project URLs when forking.
- **Embedded.** Point an iframe at the game file itself to avoid nesting the wrapper. GitHub READMEs strip iframes, so use a normal link there.

```html
<iframe
  src="https://datadrivenangel.github.io/clortal/Alignment-Testing.html"
  title="Clortal — Alignment Testing"
  style="display:block;width:100%;aspect-ratio:16/9;border:0"
  allow="fullscreen; autoplay"
  allowfullscreen>
</iframe>
```

If the host applies an iframe sandbox, it must allow scripts and pointer lock for the full experience. Check that the host permits framing and that its content security policy allows the bundled script and WebAssembly. Retain the click-to-start interaction for audio and pointer capture.

## 11. Verify the release

The reference browser scripts assume Linux, Chromium at `/usr/bin/chromium` and a writable `/tmp`. They launch Chromium with its sandbox disabled. Run them in an isolated test environment with trusted project files, or adapt the launch options to your environment. Playwright is an optional test dependency.

```sh
npm run build
npm install --no-save --package-lock=false playwright
node test.cjs
QA=1 node build.mjs
node check.cjs
```

`test.cjs` exercises the release HTML, including menus, centered aim, portal placement and direct chamber launch. The QA build appends `verify.js` to expose simulation hooks. `check.cjs` drives both story routes, falling, interrupted and completed votes, mouse deltas and speech playback. Keep `qa.html` out of releases.

These tests inject HTML into Chromium. They do not prove a downloaded file or live iframe works under the destination site's policies. Test each intended delivery path separately.

### Release checklist

- [ ] A clean build includes all assets and licenses. The offline build makes no required network requests.
- [ ] A first-time player can identify the goal and valid targets without hearing dialogue.
- [ ] Aim, camera and interaction agree after resize, pause, resume and a portal crossing.
- [ ] Both portal directions work at an angle, with and without a carried object.
- [ ] Dropping an object into a pit and falling while holding it both leave a solvable room.
- [ ] Interrupted progress, completed progress, restart and direct launch follow the reset contract.
- [ ] Both story branches reach the intended ending. Speech stops on restart and captions remain readable.
- [ ] The game remains usable at the smallest supported viewport and on the slowest target GPU.
- [ ] The published iframe accepts focus, mouse capture and keyboard input. Escape returns control.
- [ ] Record the tested commit, artifact size, test results, deployment URL and any untested devices.

### Troubleshooting

| Symptom | First check |
| --- | --- |
| Aim drifts or accelerates at the screen edge | Remove duplicate input paths and edge turning. Apply raw deltas once. |
| The reticle highlights the wrong surface | Compare camera and ray transforms. Check whether another wall occludes the target. |
| A portal looks like a flat monitor | Sample with projected screen coordinates and update the virtual camera each frame. |
| The destination is black or shows the back of a wall | Check the clip-plane normal, render target, projection and visibility restoration. |
| The player immediately returns through a portal | Check the approach direction and destination clearance. |
| A beam appears before the pad is powered | Convert numeric WASM results to booleans. Three.js checks visibility against literal `false`. |
| The room slows down only with both portals visible | Measure all passes, then reduce target resolution and transparent overdraw. |
| An old voice line plays after restart | Invalidate pending decodes and stop the previous audio source. |
| The game works alone but fails inside the host | Inspect focus, sandbox flags, pointer lock, autoplay and framing policy. |

## 12. Hand off the next build

Prioritize work by the player experience it unlocks. More chambers benefit from shared level data and validation. Momentum puzzles may justify a rigid-body engine such as Rapier. Floor portals need full orientation transforms. Add dynamic shadows, bloom or recursive views only after profiling. Build an editor when the level format has stabilized, and version saved progress before changing the campaign structure.

### Reusable instruction for a future coding agent

> Read this guide and inspect the target repository before editing. Fill out the brief in section 1. State the core rule, the shortest winning sequence and one recoverable failure. Build a playable room with simple geometry first. Keep the camera and targeting math together, and drive visuals, hints and sound from the same puzzle state. Add a second challenge that changes how the player uses the rule. Preserve the offline build unless the project calls for a different delivery model. Test the shipped artifact and report which paths you actually verified. Leave a guide to the important files, build commands, known limitations and the next useful experiment.
