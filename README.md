# Sneak Out: Missions

A 60 second 3D stealth game set on the Thapar campus. Slip out of Tejas Hall, finish three secret jobs, hide from the guards and reach the bonfire at Nirvana. It runs offline from a single HTML file.

## Run it

You need [Node.js](https://nodejs.org) 18 or newer.

```bash
npm install
npm run build
```

Open `dist/index.html` in Chrome or Edge. While you are working, run `npm run watch` and refresh the browser after each save.

## Where things are

The files in `src/game` are joined in number order, so they share the same variables and must keep their number order.

| File | What it holds |
| --- | --- |
| `01-settings.js` | Round time, speeds, guard routes, jobs, hiding places |
| `02-map-and-ground.js` | Building outlines, collisions, roads and ground |
| `03-sky-and-light.js` | Sky, sun, moon, time of day |
| `04-buildings-and-campus.js` | Hostels, labs, Skywalk, name boards |
| `05-people-and-objects.js` | Characters, trees, cars, main building, gates, girls' hostels |
| `05b-nirvana-park.js` | Nirvana Park: pond, walls, gardens, seating, water tower |
| `05c-campus-details.js` | Trees outside the park, tiled roofs, solar panels, pool, SBOP Lawns, houses across Ablowal Road |
| `05d-gates-and-boundary.js` | The three campus gates, the boundary walls (`EDGE` holds their lines) and the trees along them |
| `06-jobs-guards-hiding.js` | Job markers, hiding places, guards |
| `07-sound.js` | Sound effects and ambience |
| `08-game-rules.js` | Movement, being seen, winning and losing |
| `09-leaderboard.js` | Winners and scores |
| `10-drawing.js` | Camera, lights and the small map |
| `11-screens-controls.js` | Menus, buttons, keyboard |
| `../index.html`, `../style.css` | Page and styling |
| `../data/` | Map, textures, people and trees. Generated, so do not edit by hand |

## Working together

1. Get the latest code: `git switch main`, then `git pull`
2. Start a branch: `git switch -c your-change`
3. Make the change, run `npm run build` and play one round
4. Save it: `git add .`, then `git commit -m "Say what changed"`
5. Send it: `git push -u origin your-change`
6. Open a pull request on GitHub. The other person checks it and merges it

Never push straight to `main`. Tell each other before editing the same file.

## Built with

three.js, esbuild, Web Audio, browser localStorage for the leaderboard.

## Credits

- Campus map: © OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright)
- People: MakeHuman (CC0). Walking and running motion: Mixamo
- Trees: EZ-Tree
- Font: Poppins (OFL)
