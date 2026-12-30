# Thapar Map Mission

A 60 second 3D stealth game set on the Thapar campus. Pick one of three missions, finish the tasks, hide from the guards and burst the skyshot at Nirvana, which draws the Makeathon poster in the sky. It runs offline from a single HTML file.

## Run it

To change the code you need [Node.js](https://nodejs.org) 18 or newer.

```bash
npm install
npm run build
```

To play, open `index.html` in Chrome or Edge. The game is already built, so playing needs no install.

After changing code, run `npm run build` to rebuild `index.html`. While you are working, run `npm run watch` and refresh the browser after each save.

## Where things are

All files sit in one folder. Do not edit `index.html`, because each build writes it again. The numbered files are joined in number order, so they share the same variables and must keep their number order.

| File | What it holds |
| --- | --- |
| `01-settings.js` | Missions, tasks, score, round time, speeds, guard routes, hiding places |
| `02-map-and-ground.js` | Building outlines, collisions, roads and ground |
| `03-sky-and-light.js` | Sky, sun, moon, time of day |
| `04-buildings-and-campus.js` | Hostels, labs, Skywalk, name boards |
| `05-people-and-objects.js` | Characters, trees, cars, main building, gates, girls' hostels |
| `05b-nirvana-park.js` | Nirvana Park: pond, walls, gardens, seating, water tower |
| `05c-campus-details.js` | The footpath to COS, Trees outside the park, tiled roofs, solar panels, pool, SBOP Lawns, houses across Ablowal Road |
| `05d-gates-and-boundary.js` | The three campus gates, the boundary walls (`EDGE` holds their lines) and the trees along them |
| `06-jobs-guards-hiding.js` | Job markers, hiding places, guards |
| `06b-skyshot.js` | The skyshot box, the burst and the poster in the sky |
| `07-sound.js` | Sound effects and ambience |
| `08-game-rules.js` | Movement, being seen, winning and losing |
| `09-leaderboard.js` | Winners and scores |
| `10-drawing.js` | Camera, lights and the small map |
| `11-screens-controls.js` | Menus, buttons, keyboard |
| `page.html`, `style.css` | Screens, text and layout |
| `theme-mlsc.css` | The MLSC look: colours, pixel fonts, buttons and panels |
| `data-*.js` | Map, textures, people and trees. Generated, so do not edit by hand |
| `build.mjs` | Joins everything into `index.html` |
| `index.html` | The finished game. Open this to play |

## Missions

`MISSIONS` in `01-settings.js` holds every mission: name, start, tasks and guard walks. Add a block there to add a mission. `JOB` holds the tasks they share.

| Mission | Starts at | Tasks |
| --- | --- | --- |
| Skywalk Delivery | Skywalk | 4 |
| Hostel Breakout | Tejas Hall | 5 |
| Stage Crew | Makeathon stage | 7 |

## How a winner is decided

Every result gets a score out of 1000, worked out the same way for every mission (`points` in `01-settings.js`):

- Tasks: 500. The last 150 come only with the skyshot, so anyone who finishes is above anyone who does not.
- Speed: 300, only for those who finish.
- Not being seen: 200.

For an event, turn on Settings, Event mode. Everyone plays the qualifier, then **Start the final (top 8)** gives the best eight one try each at Hostel Breakout with stricter guards. The highest score wins.

## Working together

Never push straight to `main`. Tell each other before editing the same file.

## Built with

three.js, esbuild, Web Audio, browser localStorage for the leaderboard.

## Credits

- Campus map: © OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright)
- People: MakeHuman (CC0). Walking and running motion: Mixamo
- Trees: EZ-Tree
- Fonts: Sixtyfour, VT323 and Poppins (OFL)
