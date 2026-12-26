# Falling Icarus

An angelic Gothic space shooter with modular starfighters, weapon mastery and evolving enemy formations.

## Play

Download and extract the repository, then open [falling-icarus.html](falling-icarus.html) in a modern browser. Keep all MP3 tracks beside the HTML file. No build step is required.

Choose Mortal, Guardian, Archangel or Seraphim. Higher difficulties add enemy rows and reduce supply drops while increasing score multipliers. Defeat the level 20 boss to unlock Evolve.

On your first flight, choose who steers and who fires: you, the autopilot or a mix. Flying manually raises the score multiplier. Change it before any round in the hangar's CTRL tab.

## Forever War

Select Forever War on the title screen and choose a difficulty. The preflight hangar includes all parts, weapon choices, cosmetics and three orbs. This loadout is separate from Campaign and Evolve. Weapons start at level 1 each flight and retain earned XP when swapped. Matching orb weapons share their own progression.

The flight continues after every boss without a repair stop. A Mega Boss appears every fifth encounter. The scenery fades into the next environment over six seconds just before each boss and stays there through the fight and the following waves. The enemy planner learns from formation survival, firing opportunities and broad movement habits during the flight.

- Use the right-hand menu on desktop or open Loadout on smaller screens to swap weapons and change pilot control. C toggles between autopilot and full manual. Use WASD or arrows to fly and Space to fire in manual mode.
- Tap or click falling capsules to collect them. Steering and firing manually bring rewards sooner. PTS adds score, XP grants 180 XP to each equipped weapon type and +½× adds 0.5 to the score multiplier for 25 seconds. Each stack expires independently.
- The Forever War leaderboard ranks scores within each difficulty and shows active survival time. Pause and cinematic time are excluded.

## Development

The HTML file contains the game logic, styles, procedural graphics and sound effects. The soundtrack uses relative paths.

## Global scores

Open Global Scores from the title screen. After a flight ends, choose Post score and enter a public callsign. Each difficulty has its own top 100. The board opens on the selected difficulty and posts flights to the tier they were played on. Ties favor the earlier submission. A star identifies flights started in Evolve.

The game runs offline, but shared scores require the Worker. Build the static files with the existing Cloudflare build command and run Wrangler from this repository root so it reads wrangler.jsonc.

```sh
mkdir -p dist && cp falling-icarus.html dist/index.html && cp *.mp3 dist/
npx wrangler dev
```

The Hall Durable Object stores rankings in SQLite. Anonymous run tickets expire after 24 hours and are cleaned up on subsequent starts. The Worker rate-limits writes, validates submissions and accepts only one result per ticket. The browser calculates scores, so this is a casual leaderboard without verified replays or reserved names.
