# Skygarden Archipelago — Spot the Difference

[![make.fun · best-spot-the-difference-game-20261216-0400](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/giandraharfan11-crypto/best-spot-the-difference-game-20261216-0400/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/giandraharfan11-crypto/best-spot-the-difference-game-20261216-0400/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)

Six floating garden isles drift above a sea of clouds, and every isle has a
twin. The twins look identical at a glance — but a lantern has changed colour,
a kite has flipped, a villager's shirt is different, something has quietly
vanished or appeared. Find every difference before the sky-clock runs out.

## How to play

- Two near-identical pictures sit side by side: **ORIGINAL** on the left,
  **CHANGED** on the right. The big red counter at the top — *Sisa: N left* —
  always shows how many differences remain, with a dot for each one.
- Click (or tap) a difference in **either** picture. A pulsing green ring with
  a check badge marks it on both pictures at once, with a burst of sparkles.
- Wrong clicks cost 40 points and 5 seconds, and break your combo.
- Chain finds quickly to build a **combo**: each extra link is worth +25.
- Stuck? You have 3 **hints** per isle. A hint makes a golden ring sparkle
  around one unfound difference on both pictures (costs 75 points).
- Clear an isle to earn up to **3 stars** — fast, accurate hunts earn more —
  plus a time bonus of 5 points per second left.

Animated life fills every frame — drifting clouds, flapping birds, swaying
lanterns and palms, a turning windmill, a waterfall spilling into the cloud
sea, butterflies over the terraces — while the differences themselves stay
perfectly still, so a careful eye is always rewarded. A level map, pause
card, star-rated win screen, and a draining timer bar with a danger state
under 30 seconds keep the hunt tense and readable.

## The six isles

1. **Dawn Harbor of Awan** — 8 differences under a rainbow at sunrise.
2. **Volcano Tea Terraces** — 9 differences beneath a smoking volcano.
3. **Lantern Night Market** — 10 differences by moonlight and lantern glow.
4. **Coral Atoll Gardens** — 9 differences in bright tropical colour.
5. **Rainforest Canopy Village** — 10 differences deep in the green.
6. **Sunset Rice-Field Isles** — 10 differences in the last golden light.

Differences are hidden by design across the whole scene: things vanish,
appear, change colour, shift, grow, or flip — spread from the kites and
lanterns in the sky down to the flowers and boats on the cloud sea.

## Controls

| Input | Action |
| --- | --- |
| Mouse / touch | Click a difference in either picture |
| Arrow keys | Move the keyboard magnifier |
| Tab | Switch the magnifier between pictures |
| Enter / Space | Guess at the magnifier |
| H | Use a hint |
| P / Esc | Pause |
| R | Restart the isle |
| M | Mute |
| 1–6 | Jump to an isle |

## About the build

Everything is original and procedural: the dioramas are painted object by
object on a canvas (stilt houses, market stalls, windmill, villagers, palms,
boats, kites, lanterns), and the gamelan-flavoured music and sound effects are
synthesised with WebAudio — no image or audio files, no libraries, no network
requests. The game is plain static files under `game/`; open `game/index.html`
in desktop Chrome, or run `node serve.ts` and visit the local address it
prints. Source is split by job: `levels.js` (the six isles), `art.js` (scene
building and painting), `audio.js` (music and effects), `rng.js` (seeded
randomness), `main.js` (game logic, HUD, input), `style.css` (page shell).

Screenshot staging modes for the cover art live behind `?shot=cover`,
`?shot=play`, `?shot=hint`, and `?shot=win`.

MIT licensed — see `LICENSE`.
