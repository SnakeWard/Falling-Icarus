# Falling Icarus

An angelic Gothic space shooter with modular starfighters, weapon mastery and evolving enemy formations.

## Play

Download and extract the repository, then open [falling-icarus.html](falling-icarus.html) in a modern browser. Keep all MP3 tracks beside the HTML file. No build step is required.

Choose Mortal, Guardian, Archangel or Seraphim. Higher difficulties add enemy rows and reduce supply drops while increasing score multipliers. Defeat the level 20 boss to unlock Evolve.

On your first flight, choose who steers and who fires: you, the autopilot or a mix. Flying manually raises the score multiplier. Change it before any round in the hangar's CTRL tab.

## Celestial Forge

Open **Forge** or press **F** in the hangar or during a flight. Combat pauses while the panel is open. Each weapon unlocks two paths at mastery level 3. Select one path to commit immediately, or return to the game and decide later. The gold Forge button shows how many decisions are ready.

- Choices follow the weapon when swapping. Matching orb copies share one choice and ship weapons have their own.
- Starting a new Campaign or Forever War resets paths. Evolve restores the choices in the round 20 checkpoint.
- Foundry variants inherit the base weapon’s options and keep separate mastery and choices. Existing mastery perks and equipment sets remain active.

| Weapon family | First path | Second path |
| --- | --- | --- |
| Vulcan Gatling | Siege Rounds | Twin Feed |
| Dawn Pulse Gatling | Storm Relay | Frost Coil |
| Ion Railgun | Gravity Well | Splinter Lance |
| Shotgun | Ember Rain | Magnetic Choke |
| Archangel Swarm | Seraph Brood | Antimatter |
| Lunar Crescent | Returning Tide | Eclipse |
| Cherub Hunter | Choir Carrier | Martyr |
| Censer Flak | Cinder Veil | Afterglow |
| Large Beam | Prism Array | Solar Pillar |
| Missile Barrage | Ripple Launch | Seismic Charge |
| Multi-Stream | Needle Drive | Starburst |
| Micro Spread | Scatter Crown | Coherent Fan |
| Mini Homing | Pursuit Drive | Winter Bite |
| Cryo Laser | Glacier Wall | Mirror Lance |
| Chain Lightning | Relay Crown | Thunderhead |

Keep `engine/forge.js` next to the game in its engine folder. The deployment build copies this file to `dist/engine/`. Run `node test-forge.mjs` from the repository root to verify path coverage and projectile behavior.

## Forever War

Select Forever War on the title screen and choose a difficulty. The preflight hangar includes all parts, weapon choices, cosmetics and three orbs. This loadout is separate from Campaign and Evolve. Weapons start at level 1 each flight and retain earned XP when swapped. Matching orb weapons share their own progression.

The flight continues after every boss without a repair stop. A Mega Boss appears every fifth encounter. The scenery fades into the next environment over six seconds just before each boss and stays there through the fight and the following waves. The enemy planner learns from formation survival, firing opportunities and broad movement habits during the flight.

- Use the right-hand menu on desktop or open Loadout on smaller screens to swap weapons and change pilot control. C toggles between autopilot and full manual. Use WASD or arrows to fly and Space to fire in manual mode.
- Tap or click falling capsules to collect them. Steering and firing manually bring rewards sooner. PTS adds score, XP grants 180 XP to each equipped weapon type and +½× adds 0.5 to the score multiplier for 25 seconds. Each stack expires independently.
- The Forever War leaderboard ranks scores within each difficulty and shows active survival time. Pause and cinematic time are excluded.

## Celestial Foundry

Open **Foundry** in the hangar to browse add-on designs. Their ordinary equipment slots show the same inventory and purchases. Campaign and Evolve use the existing Solar Scrap economy. A round requirement controls when a design becomes purchasable. Forever War offers every design at launch. Rarity affects selection chances, with higher tiers gaining weight as the run progresses. It does not multiply item damage.

### Stock and sets

Campaign and Evolve draw up to four unowned offers per visit, or six after a Mega Boss. The previous stock is less likely to repeat. Offers use a separate seeded random stream so browsing never changes combat. Rerolls cost 10 Solar Scrap, then 5 more for each subsequent reroll that visit. A reroll must bring in at least one new offer. Buying a design moves it to Owned for the run. The Catalog shows future designs and designs off rotation. The same purchase restrictions apply in the other hangar tabs.

Mega caches include an Exalted or higher design when available. Clearing rounds 15, 20 and 40 raises the guaranteed tier for that visit to Divine, Transcendent and Relic respectively when eligible. Forever War skips the shop rolls and gives the player the full inventory and all set options.

Open Sets to see required equipment and activate a bonus by wearing every piece. Orb slots do not substitute for primary or secondary weapons. Changing the loadout updates bonuses immediately.

- Vesper Choir adds one wave to each ship volley from Vesper Arc.
- Bastion clears nearby breakable shots on shield collapse, with a 12-second cooldown.
- Archangel splits each ship swarm missile into two smaller tracking missiles on impact. Each deals 12% of the original damage and cannot split again.
- The Fallen converts a kill at full shields into 15% extra weapon damage for three seconds. Repeated triggers refresh the timer. In Forever War each trigger spends one Siphon reserve point.

### Adding a pack

1. Copy a file from `vendor/*.json` to a new JSON filename in that directory. Keep `version` at 1 and put the designs in the `items` array.
2. Give each entry a permanent lowercase ID, unique across all slots and built-in equipment. Use letters, digits and underscores. Changing the ID creates a new item with separate mastery.
3. From the repository root, run `node build-vendor.mjs` then `node test-vendor.mjs`. Commit the JSON and generated `vendor/catalog.js`. The generated file lets the browser load the catalog directly from disk.
4. Open the game, choose Forever War and enter the Foundry to try every design. Check Campaign separately for price and unlock round.

The Worker build runs `node build-vendor.mjs --deploy` automatically through wrangler.jsonc. It writes the bundle to `dist/vendor/catalog.js` from source JSON. Keep the existing HTML and audio copy step. If deploying static files without Wrangler, run the same command after copying the HTML and audio.

### Design fields

Every entry needs `id`, `name`, `slot`, `desc`, a six-digit hex `color` and a whole-number `cost`. The optional `round` defaults to 1. Later rounds require a positive price. The optional `rarity` defaults to Standard. Other choices are Sanctified, Blessed, Exalted, Divine, Transcendent and Relic.

- **Weapons** use `primary` or `secondary`. Supply a built-in weapon ID from that slot as `base`, plus `short`, `baseDamage` and `baseCooldown` in seconds. Railgun variants also accept `velocity` in pixels per second. The template supplies firing logic, effects, sound, milestones and orb compatibility. Ship and orb XP remain independent.
- **Parts** use `hull`, `wings`, `core`, `shield`, `ai` or `thruster`. Set `base` to a built-in part from the same slot. The `stats` object replaces individual fields on that template. Other fields and the visual shape are inherited.
- **Paint** uses `paint`. Provide hex colors for hull, wing, trim, cockpit and flame, and a comma-separated RGB string for trail. Paint unlocks follow the existing identity save rules.

A pack may include a sets array alongside items. See vendor/reliquary.json for the effect keys, display names, colors and required slot IDs. Sets resolve after all packs load. Each effect may be registered once. New set effects, behaviors and shapes require game code. Catalog entries cannot supply executable handlers. Invalid entries are skipped with a browser console warning. Files are processed in filename order and the first valid ID wins. If the entire bundle is missing, the built-in hangar still works. A missing equipped item in an Evolve save falls back to starter gear for that session.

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

### Battlefield events

Campaign and Forever War draw from a seeded seven-event deck during timed formations. Each event has a two-second warning and seven seconds of activity. A quiet window protects the last ten seconds before bosses. Difficulty affects event spacing, meteor density and stellar pull.

- Solar flares reduce predictive lead. Stellar collapse pulls the fighter and breakable shots sideways.
- Amber meteor tracks and pink battery lanes threaten both sides. Environmental hits slow and weaken enemies, leaving the finishing blow to the player.
- A drifting wreck screens breakable shots. Rogue squadrons exchange fire with nearby enemies.
- Stay within the distress ring for one second to repair 10% hull and earn 300 base points.

Run `node test-events.mjs` to check scheduling, hazards, rescue rewards and boss exclusions.

### Enemy factions

The incoming boss determines the fleet in Campaign and Forever War. Faction crests complement the existing alien weapon colors. The hangar shows the doctrine before launch. Rival squadrons belong to one of the two opposing factions and delay enemy fire during their raids.

| Faction | Commanders | Formation doctrine | Signature attack |
| --- | --- | --- | --- |
| Solar Synod | Aurelius, Helios, Seraph | Increased fire cadence on attack runs | Golden Lances, three offset lanes |
| Iron Sepulchre | Talos, Maw, Mothership | Heavy ships absorb half the first hit up to 20% of max hull | Iron Gate, a staggered wall with a safe gap |
| Veil Choir | Daedalus, Chimera, Cathedral | Ranks trade firing speed every two seconds | Violet Helix, alternating fast and slow projectiles |

The third attack in each five-attack cycle uses the faction signature unless an Evolve mutation is due. Run `node test-factions.mjs` to verify assignments and combat rules.
