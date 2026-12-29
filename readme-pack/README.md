<p align="center"><img src="media/banner.svg" alt="Night Drive" width="100%"></p>

<p align="center">
  <img src="https://img.shields.io/badge/three.js-3D-00f0ff?style=for-the-badge&labelColor=0b0618" alt="three.js">
  <img src="https://img.shields.io/badge/platform-browser-ff2d95?style=for-the-badge&labelColor=0b0618" alt="browser">
  <img src="https://img.shields.io/badge/wanted_level-HIGH-ffe14d?style=for-the-badge&labelColor=0b0618" alt="wanted level high">
</p>

> **`> INCOMING TRANSMISSION`**
> The rain's just stopped. The neon's still on. Two patrol cars are on your tail and there's a chopper overhead. **Drive.**

## ⚡ THE CHASE

<p align="center"><img src="media/chase.gif" alt="Police chase gameplay" width="80%"></p>

## 🌉 THE JUMP

<p align="center"><img src="media/jump.gif" alt="Drawbridge jump gameplay" width="80%"></p>

## 🎮 CONTROLS `// keyboard only`

| Key | Action |
| :---: | :--- |
| <kbd>↑</kbd> <kbd>W</kbd> | `BOOST` |
| <kbd>↓</kbd> <kbd>S</kbd> | `BRAKE` |
| <kbd>←</kbd> <kbd>→</kbd> <kbd>A</kbd> <kbd>D</kbd> | `STEER` |
| <kbd>Space</kbd> | `REBOOT` after game over |

## ☠️ SURVIVAL PROTOCOL

- 🚓 **Stay fast.** Under about 86 km/h, the police gain on you.
- 💥 **Don't crash.** Oncoming traffic slows you right down.
- 🌊 **Hit the bridge at 100+ km/h**, or you're swimming.

## 🛠️ SYSTEM SPECS

- 🌃 Endless neon seafront with palms, parked cars and lit hotels
- 🌧️ Wet asphalt, puddles and blurred reflections
- 🚁 Helicopter searchlight with a visible beam
- 💨 Bloom, light fog and speed-based motion blur
- 🧱 Instanced rendering for the repeated street objects

## 🚀 BOOT IT UP

You need Python 3 and a modern browser.

```bash
python start.py
```

## 📁 FILE SYSTEM

```text
night-drive/
├── index.html     the page
├── src/           game code
├── models/        3D models (GLB)
├── tools/         Blender model builder
├── lib/           three.js
└── media/         banner and GIFs
```

Rebuild the models (needs Blender): `blender --background --python tools/build_models.py`

> ⚠️ Heavy on graphics. It runs best with a decent graphics card.

---

<p align="center"><code>ALL NAMES, SIGNS AND MODELS ARE MADE UP</code><br>
three.js is used under the MIT licence (see <code>lib/three-LICENSE.txt</code>)</p>
