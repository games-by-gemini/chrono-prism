![Chrono Prism banner](.arcadible/banner.png)

# Chrono Prism

## Bend light. Rewind time.

Split laser beams through crystal prisms and rewind time clones of your past moves to solve harmonic light-circuit arenas.

---

Pilot the **Prism Core** across twelve harmonic light-circuit sectors where optics and time manipulation collide. Guide high-energy photon streams from emitters into color-matched resonators by rotating crystal mirrors, splitting white light into cyan and magenta spectra, and holding quantum phase pads open.

When one pilot is not enough, trigger a **Chrono Rewind**: time snaps back five seconds and spawns a luminous **Time Echo** that replays your exact path and prism rotations while you move to complete the second half of the circuit.

### Controls

- **Keyboard:** Move with **WASD** or **Arrow Keys**. Press **Space** or **E** to rotate the nearest prism or pulse your shield. Press **R** or **Shift** to rewind time and spawn a Time Echo. Press **P** or **Escape** to pause.
- **Mouse:** Move the cursor to steer the Prism Core toward your pointer. **Left-click** to rotate a prism or pulse. **Right-click** (or click the on-screen Rewind button) to trigger a Chrono Rewind.
- **Gamepad:** Steer with the **Left Stick** or **D-Pad**. Press the **Bottom Face Button (A / Cross)** to rotate a prism, **Right or Left Face Button (B / X)** to rewind time, and **Start** to pause.
- **Touch:** Drag anywhere on the left half of the screen with the virtual thumbstick to steer, and tap the **Rotate** and **Rewind** action buttons on the right.

### Features

- **12 Hand-Crafted Harmonic Sectors:** Progress from basic 90-degree beam refraction to chromatic splitters, color fusion prisms, moving mirrors, phase barriers, and multi-echo temporal puzzles.
- **Time Echo Co-op With Yourself:** Record up to two simultaneous Time Echoes that hold pressure plates, block hazard pulses, and rotate prisms in sync with your present self.
- **Endless Flux Mode:** Test your reflexes and spatial reasoning in procedurally generated optical arenas for high-score runs.
- **Procedural Synth Audio:** Dynamic harmonic chords and arpeggios respond in real time as each resonator locks into phase.
- **Persistent Saves:** Built on the Arcadible SDK so your unlocked sectors, star ratings, best times, and preferences carry across every update.

---

## Develop

Chrono Prism is built with HTML5 Canvas 2D, [`@arcadible/sdk`](https://developer.arcadible.com/references/arcadible-sdk), and [Vite](https://vite.dev), into `.arcadible-public/`.

```sh
npm install
npm run dev     # a local server that reloads as you edit
npm test        # verify optical puzzle solvability, SDK save compatibility, and arc validate
arc serve       # the game as Arcadible serves it, in the Arcadible sandbox
arc deploy      # validate, build, publish, and wait until it's published
```

The version lives in `package.json`. A prerelease version (such as `0.2.0-beta.1`) deploys to `staging`, and a release version (such as `0.2.0`) deploys to `production` and updates the store page.

The values you publish for the game, such as a daily puzzle or an event's switch, are JSON files in `.arcadible-data/values/`, which `arc serve` reads: `arc value set` writes one, making the folder, and publishes them with `--production` or `--staging` ([arc value](https://developer.arcadible.com/references/arcadible-cli/arc-value)).

### References

- [Arcadible Manifest](https://developer.arcadible.com/references/arcadible-manifest)
  - [game.title](https://developer.arcadible.com/references/arcadible-manifest#game.title)
  - [game.tagline](https://developer.arcadible.com/references/arcadible-manifest#game.tagline)
  - [game.bio](https://developer.arcadible.com/references/arcadible-manifest#game.bio)
  - [game.description](https://developer.arcadible.com/references/arcadible-manifest#game.description)
  - [game.gallery](https://developer.arcadible.com/references/arcadible-manifest#game.gallery)
