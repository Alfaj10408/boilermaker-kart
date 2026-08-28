# Boilermaker Kart: Campus Rush

A small browser driving game set on a stylized version of Purdue
University's West Lafayette campus. Third-person chase camera, built
with Three.js. No install, no backend.

**Play it:** https://alfaj10408.github.io/boilermaker-kart/

## Controls

| Key | Action |
| --- | --- |
| `W` / `Up` | Accelerate |
| `S` / `Down` | Brake and reverse |
| `A` `D` / `Left` `Right` | Steer |
| `Space` | Handbrake slide |
| `R` | Back to the start |

## Current state

This is **Version A**, a driving prototype. It has the car, the chase
camera, a 2,085 m road loop, terrain, and campus scenery. The race
itself is not built yet: no countdown, timer, lap counting, or finish
screen. Those come next.

Driving uses a grip limit rather than fixed steering, so the tightest
corner needs braking from about 150 km/h down to 90.

## Running it locally

Any static web server works. A small one is included:

```bash
python server.py      # Windows
python3 server.py     # WSL, Linux, macOS
```

Then open http://localhost:8000.

The game needs a web server because it uses JavaScript modules. Opening
`index.html` straight from the file system will not work.

## Layout

```
index.html      page, HUD, title screen
style.css
game.js         main loop, input, chase camera
track.js        road loop and road meshes
world.js        terrain, sky, lights, campus scenery
car.js          car shape and driving physics
vendor/         Three.js r185, MIT licensed
server.py       local development server only
```

## google3d-test.html

A separate experiment testing whether Google's Photorealistic 3D Maps
could supply the real Purdue campus instead of the handmade one. It
needs your own Google Maps JavaScript API key, entered in the page. No
key is included here, so the published version shows a setup panel.

It is not part of the game and does not share any code with it.

## Credits

All art and geometry are original, generated from simple shapes and
textures drawn in code. No copyrighted game assets are used.

Three.js is included under the MIT licence. See `vendor/LICENSE`.

Not affiliated with or endorsed by Purdue University.
