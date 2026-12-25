# Ember Isle

[![make.fun](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/blessed-user/ember-isle/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/blessed-user/ember-isle/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)

A low-poly 3D open-world island in three.js. Explore Ember Isle on foot or in the Rover, talk to six named villagers, collect fifteen aether shards, complete five side quests, discover five landmarks and light the five Ember Beacons to awaken the island.

![Ember Isle overlook](screenshots/1-overlook.jpg)

## Play

No build step and no network: plain static files with three.js vendored locally.

```powershell
node serve.ts            # then open http://localhost:8080
# or any static server pointed at game/, e.g.  python -m http.server -d game 8080
```

## What's on the island

- **Procedural terrain** — heightmap island with grass highlands, sandy beaches, rock ridges, ocean, warm low sun, sky dome, fog, scattered low-poly pines and rocks.
- **Third-person explorer** — a low-poly character with hat and backpack: `WASD` move, `Shift` run, drag the mouse to orbit the camera, wheel to zoom, walk/run animation.
- **The Rover** — parked at Ember Dock. Walk up and press `E` to ride or dismount. `WASD` to drive, wheels spin and steer, HUD shows speed in km/h.
- **Five named landmarks** — Warden's Lighthouse — a realistic stone lighthouse with a glowing cyan crystal, generated locally with Z-Image-Turbo + TRELLIS.2 — plus Hollow Bell (stone arch with a swaying bronze bell), Aether Relay Tower (lattice mast with a blinking lamp), Sunken Gate (stone columns standing in the shallows), Ember Dock (wooden pier with lanterns, crates and a rowboat).
- **Ember Beacons** — five beacon sites. Press `E` near one to light it: flame, embers and an orange light. The HUD tracks `n / 5`, names the next target and its distance. Light all five and the island awakens.
- **Six named villagers with dialogue** — Old Tam, Pip, Mara the Keeper, Tink the Tinker, Brann the Wayfarer and Sister Elowen stand around the island; walk up and press `E` to talk, with multi-line back-and-forth dialogue in a HUD panel.
- **Fifteen aether shards to collect** — glowing octahedron shards with orbiting rings float along the roads; walk into one to collect it, tracked as `n / 15` on the HUD.
- **Five side quests with toast notifications** — Isle Greetings, Shard Hunter, Cartographer's Round, Roadrunner and First Light; completing one pops a toast and advances the `n / 5` HUD counter.
- **Landmark discovery banners** — approach any of the five landmarks to trigger a `Discovered: ...` toast.
- **Aether lighthouse 3D model, cobblestone roads, rune stones and brass trim** — the medieval aether-tech theme runs through terrain, landmarks and HUD.
- **Wildlife** — ten gulls circling the island on flapping wings and six isle goats grazing the highlands.
- **Traveler's camp** — canvas tents, a crackling campfire, log seats and a cyan banner at a roadside camp.
- **Rune waystone shrine** — two rune-carved pillars framing a lintel, with a floating cyan crystal and a glowing ring.
- **Shipwreck** — a broken hull, leaning mast and torn sail beached on the shore.
- **Signposts** — wooden direction boards with cyan lamps at three road junctions.
- **Guiding trail** — glowing dashed trail on the ground from you to the next beacon, plus a tall light beam at the target. Cobblestone roads link the landmarks.

**Theme:** Medieval aether-tech: cobblestone roads, rune-carved standing stones, brass fittings and cyan aether beacons.

## HUD & controls

| Input | Action |
| --- | --- |
| `W A S D` / arrows | Walk (or drive the Rover) |
| `Shift` | Run |
| Mouse drag / wheel | Orbit / zoom camera |
| `E` | Light Ember Beacon · Ride the Rover · Dismount |
| `M` | Toggle the full island map (`Esc` closes it) |

- Top-left: task panel (EMBER ISLE, beacon checklist with ticks, next target + distance).
- Top-centre: compass strip with cardinal marks and an orange target diamond.
- Bottom-right: 2D minimap (coast, roads, beacon dots lit gold / unlit grey, player arrow, rover pip).
- Bottom-left: context prompt, Rover speed when riding, and the `M` map hint.
- `M` overlay: stylised chart of the island — coast and depth rings, roads, landmark icons with names, route to the next beacon, player arrow, legend and beacon checklist.

## Deterministic screenshots

`game/index.html?shot=NAME` poses the world and sets `window.__shotReady = true` after two rendered frames:

| name | shows |
| --- | --- |
| `overlook` | explorer on the hill road; Rover and pier in view, lighthouse on its headland, 1/5 lit |
| `rover` | driving the Rover down a dirt road toward the glowing Sunken Gate beacon, 2/5, speed on the HUD |
| `talk` | talking to Old Tam at Ember Dock with a dialogue panel open, 3/5 |
| `beacon` | standing beside the newly lit Sunken Gate beacon with the Sunken Gate columns behind, 3/5 |

```powershell
python tools/shoot.py .     # writes screenshots/1-overlook.jpg … 4-beacon.jpg
```

## Project layout

```
game/
  index.html        import map + HUD markup
  styles.css        HUD / map overlay styling
  vendor/three.module.min.js
  src/terrain.js    islandHeight, buildTerrain, world data (landmarks, beacons, roads)
  src/landmarks.js  buildLandmarks — the five landmarks
  src/player.js     createPlayer — low-poly explorer
  src/vehicle.js    createRover — the Rover
  src/npc.js        createVillagers — six named villagers
  src/shards.js     createShards — fifteen aether shards
  src/journal.js    createJournal, SIDE_QUESTS — side quest tracking
  src/quest.js      createQuest, createTrail — beacons, beams, guiding trail
  src/hud.js        createHud — task panel, compass, minimap, prompt, full map
  src/main.js       renderer, input, camera, simulation, shots
screenshots/        captured shots
tools/shoot.py      headless Chromium screenshot runner
main.ts             packaging: copies game/ + screenshots/ into out/ and writes dossier.json
shots.json          screenshot list
```

## License

MIT © 2026 blessed-user
