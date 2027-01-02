# Falling Icarus

An angelic Gothic space shooter with modular starfighters, weapon mastery and evolving enemy formations.

## Play

Download and extract the repository, then open [falling-icarus.html](falling-icarus.html) in a modern browser. Keep all MP3 tracks beside the HTML file. No build step is required.

Choose Mortal, Guardian, Archangel or Seraphim. Higher difficulties add enemy rows and reduce supply drops while increasing score multipliers. Defeat the level 20 boss to unlock Evolve.

On your first flight, choose who steers and who fires: you, the autopilot or a mix. Flying manually raises the score multiplier. Change it before any round in the hangar's CTRL tab.

Open **Enemy intel** in the hangar to inspect the nine enemy ships, nine bosses and all eight of Azrael’s airframes. Choose **Rival Ace** and **Separate modules** to see the hull, wings, guns and engines of each build. Select **Assemble ship** to watch the targeting and firing sequence. Choose **Bosses** and select a phase to see the armor open, locate the reactor and review each flagship’s weapons and weaknesses. Watch their firing cues and learn which shots you can intercept. The viewer starts paused if your device prefers reduced motion.

## Galactic War

Select **Galactic War** on the title screen and choose a difficulty. Explore a front, pick an orbit, survey the planet and prepare your ship. Drag and pinch or use the zoom buttons, mouse wheel and system picker. Each of the 18 systems pairs a battlefield with a flagship. Win a sortie to advance along the highlighted routes. Capture either relay to open the capital. Capturing both further weakens its hull and removes the rotating shield reinforcements.

You start with level-one weapons, basic modules and three orbs armed with Multi-Stream Bolts, Spread Shot and Homing Missiles. Your last deployed weapons, modules, orb loadout, XP and Forge choices carry across missions, retries and difficulty changes in this browser. Ship and orb mastery stay separate. Each Foundry variant trains independently. Defeat preserves earned XP. Temporary combat buffs expire after each sortie.

### Solar Scrap and equipment

Each season starts with **60 Solar Scrap**. The map and hangar show your bank. The flight HUD shows only the scrap collected on that sortie. Victory deposits the full haul including the flagship bounty. Defeat deposits half of your haul, rounded down. For example, starting with 40 banked and collecting 21 more leaves you with 50 after a defeat. Abandoning a flight forfeits its unbanked haul. Previous deposits stay safe.

Select the **scrap balance** on the map to see the technology milestones. Liberating territory opens gear for purchase. The War Foundry always stocks eligible designs without round restrictions or rerolls. You can also buy equipment in its regular hangar tab. Purchases save immediately, even if you change destinations before launch. One weapon purchase covers the ship and every compatible orb.

| Territory held | Gear available to buy |
| --- | --- |
| Starting front | Standard weapons, starter Foundry designs and cosmetics |
| 3 systems | Advanced thrusters and targeting chips |
| 6 systems | Advanced shields, hulls, wings and Archangel Swarm |
| 10 systems | Advanced cores, Lunar Crescent Cannon and Cherub Hunter Orbs |
| 15 systems | Redshift Drive |
| Any 2 capitals | Divine and Relic designs including Judgment Cannon and Omega Lance |
| Crown of Dawn | Vesper Arc and Vesper Pinions |
| Throne of Iron | Reaper Cannon and Cathedral Hull |
| Choir Eternal | Abyssal Reactor and Choir Resonator |

Each capital unlocks its own designs regardless of capture order. At the next 28-day season, the bank returns to 60 and combat purchases reset. The solo campaign has a separate bank and resets when you restart its completed map. Cosmetics and service medals remain on the device. Pilots with an existing save keep the weapons they trained or last deployed in the current war.

### Weapon mastery

All pilots share the same mastery cap in the hosted war. Personal training lasts until the end of the 28-day season. Solo mastery is separate and lasts until you restart the completed solo campaign. When browser storage is unavailable, progress lasts only for the current session.

Open **Weapon mastery** on the map to see trained weapons, Forge choices and the next milestone. Liberated capitals count toward the total. XP pauses at the cap. Liberating more territory raises the limit and you earn the new ranks through combat.

| Weapon level cap | Liberated systems | Capitals among them |
| --- | --- | --- |
| 3 | 0 | 0 |
| 4 | 3 | 0 |
| 5 | 6 | 0 |
| 6 | 8 | 1 |
| 7 | 10 | 1 |
| 8 | 12 | 2 |
| 9 | 15 | 2 |

Vanguard uses normal combat rules. Interceptor increases volley rate by 20% and awards 20% more influence. Siegebreaker adds 30% hull and awards 35% more influence. A standard victory earns 80, 100, 125 or 155 points in ascending difficulty order. Shared fronts require 200 points and capital sieges require 500. Pilots fight individual battles and contribute to one shared objective. Neither ranked ladder accepts Galactic War scores.

The hosted chart polls every 25 seconds while open. Each 28-day season rotates the attacking faction weekly. At midnight UTC that faction can recover up to 20 points on its most advanced contested front. Liberated systems stay safe until the next season. Open **War log** for events, season dates and three device-local medals.

Opening the file locally, or opening the map while the service is unavailable, starts a separate solo campaign. One victory secures a system. Solo progress stays on this browser and can be reset from the war log after all systems fall. No solo results upload later.

The Worker uses a separate instance of the existing Hall binding for /api/galaxy. It validates the route, mission, difficulty, season, elapsed time and one-use credit. Combat results are reported by the client. Run **node test-galaxy.mjs** on Node 24 to verify persistence, credit and season rules with in-memory SQLite. Run `node test-galaxy-mastery.mjs` for weapon progression, Forge paths, scrap payouts, purchase gates, campaign resets and save isolation.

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

- Solar flares reduce predictive lead and launch two coronal mass ejections. Dodge the bright curved fronts between the dashed warning lines. The trailing plasma is harmless. Each front can jam a ship once for 1.3 seconds. A direct hit interrupts weapons, linked orbs and shield protection while preserving steering and stored shield charge. An orb clipped on its own goes offline independently. Wingmen suspend their abilities, enemy guns stop firing and Iron Sepulchre plating stops absorbing hits until recovery.
- Stellar Collapse gives two seconds of warning before it pulls ships toward the singularity. Thrust against the blue-violet streams to hold your line. Autopilot uses part of its steering power to compensate. Enemy formations strain against the pull, then recover their routes. Breakable shots drift sideways while marked firing lanes stay fixed.
- Amber meteor tracks and pink battery lanes threaten both sides. Environmental hits slow and weaken enemies, leaving the finishing blow to the player.
- A drifting wreck screens breakable shots. Rogue squadrons exchange fire with nearby enemies.
- Stay within the distress ring for one second to repair 10% hull and earn 300 base points.

Keep `engine/event-light.png` beside `events.js`. It contains the solar surface, magnetic loops, accretion disk, rock relief and smoke textures. The same rocks and gun optics appear in the environmental hazards. To regenerate the artwork, run `node render-events.mjs` with Node 24. The checked-in texture ships with the game and needs no build step.

Run `node test-events.mjs` to check scheduling, hazards, rescue rewards and boss exclusions.

### Enemy factions

The incoming boss determines the fleet in Campaign and Forever War. Faction crests complement the existing alien weapon colors. The hangar shows the doctrine before launch. Rival squadrons belong to one of the two opposing factions and delay enemy fire during their raids.

| Faction | Commanders | Formation doctrine | Signature attack |
| --- | --- | --- | --- |
| Solar Synod | Aurelius, Helios, Seraph | Increased fire cadence on attack runs | Golden Lances, three offset lanes |
| Iron Sepulchre | Talos, Maw, Mothership | Heavy ships absorb half the first hit up to 20% of max hull | Iron Gate, a staggered wall with a safe gap |
| Veil Choir | Daedalus, Chimera, Cathedral | Ranks trade firing speed every two seconds | Violet Helix, alternating fast and slow projectiles |

The third attack in each five-attack cycle uses the faction signature unless an Evolve mutation is due. Run `node test-factions.mjs` to verify assignments and combat rules.

### Nemesis commanders

Open **Command archive** in the hangar to view all nine commanders, their current and best streaks, faction leaders and captured seals. The same flagship carries the same commander across Campaign, Evolve and Forever War. History is local to the browser and site. Automated and test sessions use temporary records. The combined level 40 battles are excluded.

A loss during active flagship combat gives its commander one victory, including losses to supporting units. Each of the first three wins adds 4% resistance to the most-used damage type and cuts normal attack recovery by 3%. Damage history decays by half on each subsequent defeat of the player. Warnings keep their original duration. Each faction's longest active streak holds command, with roster order breaking ties.

Defeating a returning commander awards a permanent cosmetic seal and appoints an untrained successor. Campaign salvage pays 15 scrap per rank gained plus 10 for the faction leader. Forever War awards the seal only. No score bonus applies. The first seal is worn automatically. Equip or remove wing ornaments in the archive.

Run `node test-nemesis.mjs` to check persistence, promotions, counters, rewards and leadership.

### Reliquary

Choose up to three relics in the hangar. Collection and loadout are shared by Campaign, Evolve and Forever War in this browser. Automated and test sessions use temporary data. A first boss victory guarantees one relic. Each subsequent victory rolls 20% (45% for mega bosses), with a guaranteed drop after three misses. No duplicates. Forever War discoveries can be equipped before the next run.

- **Heart of a Dying Star** – 12.5% chance of a 78-pixel nova on a kill.
- **Choir of Ash** – 10% chance of an eight-second drone on a kill, up to two.
- **Broken Halo** – Each point of excess shield regeneration adds 1% weapon damage up to 15%. A hit resets it.
- **Wings of the Fallen** – A near miss slows hostile movement and projectiles by 45% for 1.2 seconds. Eight-second cooldown.
- **Eye of Providence** – Projects the current course of approaching projectiles for up to 0.48 seconds.
- **Crown of Thorns** – Returns 35% of incoming damage after reduction, capped at 80 per hit, as a single arc to the nearest target.
- **Lazarus Core** – Restores 30% hull and 2.5 seconds of protection once per run. Refitting does not reset it.

Relic attacks cannot trigger another nova or drone. Run `node test-relics.mjs` to verify unlock and equipment rules.

### Capital ship targeting

On Mega Boss encounters, tap a system in the boss panel or press 1–4 to prioritize it. Select it again to return to automatic targeting. Nearby divers and incoming destructible threats retain emergency priority. The controls affect aim, not projectile collision.

1. **Engines** slow ship movement and arm rotation by 38%. A damaged drive slows a linked formation while that carrier survives.
2. **Shield** disables cycling wards and increases hull damage taken by 15%.
3. **Reactor** reduces damage of new main weapon attacks by 30%.
4. **Comms** slows hangar scheduling by 35% and reduces new protective waves by up to 40%.

Systems stay offline through phase changes. Existing chain hangars keep their rebuild rules. In level 40 formations, priority selects the nearest exposed system of that type. The mothership's systems remain locked until both guardians fall. System damage does not subtract from hull health or award separate points.

Run `node test-systems.mjs` for targeting and guardian tests.

### Black Box

After the death cinematic, open **Black Box · Replay & Report** on the game-over screen. Play, pause or scrub the last ten seconds of active combat. The silent replay samples the battlefield canvas at about 10 fps, keeping up to 100 reduced-resolution frames in memory. It excludes menus, death cinematics and DOM overlays. Starting another run clears the footage.

Weapon rows track each mount type and weapon across loadout changes. A volley counts once if it deals damage or intercepts a shot, regardless of pellet count, chain hits or splash. Damage includes destructible systems and excludes overkill. Faction kills count enemy units, with boss encounters reported separately. Incoming damage records shield and hull actually lost. A near miss counts once when a projectile passes within ten pixels of the hit boundary outside invulnerability.

Best score, enemy kills and near misses are local to each mode and difficulty. Automated sessions do not save records. Run `node test-blackbox.mjs` to exercise the recorder and attribution rules.

### Environmental combat

The hangar and the in-flight sector strip show the active rule. Forever War interpolates continuous effects during the existing pre-boss scenery blend. Environmental movement affects player projectiles and breakable enemy shots. Instant beams and non-breakable enemy attacks retain their paths.

| Sector | Combat rule |
| --- | --- |
| Planetfall | Breakable enemy shots travel 9% slower. |
| Event Horizon | The moving disk exerts a gentler pull on ships throughout the stage, including the boss fight. Shots bend toward the disk. |
| Nebula palettes | Predictive lead fluctuates between 36% and 88%. |
| Shattered Belt / Planetary Rings | Moving rock cover blocks physical player shots and breakable enemy shots. Ring fragments are smaller and weaker. |
| Ember Caldera / Dying Sun | Pulse heat rises 16% / 26% faster. The sun also reduces vent speed by 18%. |
| Sapphire Atolls / Stellar Nursery | Existing shield regeneration increases by 25% / 15%. |
| Aurora Glacier / Frozen Abyss | Pulse vent speed increases by 35% / 26%. The abyss also slows shots by 13%. |
| The Fold | Twisting trajectories, speed changes and lateral pull intensify with boss phase. |
| Cathedral Graveyard | A marked battery lane strikes after 1.65 seconds, slowing enemies and damaging the fighter. |
| Binary Star System | Opposing tides alternately pull the fighter and bend fire. |
| Supernova Remnant | Projectile speed pulses between 84% and 116%. |
| The Celestial Gate | Outgoing shots accelerate in waves. |
| Shattered World | Destroy falling debris for 3 scrap or up to 4 shield in Forever War. |
| Galactic Core | Lateral shear bends shots across the field. |

The battery and dangerous debris stay clear of bosses and other battlefield events. Run `node test-terrain.mjs` to check the scene rules, transitions, collisions and warnings.

### Squadron

Open Squadron in the hangar to recruit, deploy or recall up to two pilots. Solo play remains available. Campaign and Evolve share a browser-local roster, one starting credit and an additional recruitment credit per 75 seconds of active combat, including solo time. Credits stop at five total. Forever War has a separate loadout with every pilot available, starting at level one each run.

Select a pilot in **Squadron** to inspect their ship, including pilots you have yet to recruit. Drag the ship or use the rotate button. **Preview ability** shows its specialty and **Battle damage** simulates scorching. Inspection costs no credits and awards no XP. **Recruit & deploy** spends a credit. In flight, wingmen bank with the formation and show wear as your hull takes damage or a solar ejection disrupts them.

Deployed pilots gain one XP per second. Levels 2–5 unlock at 60, 150, 280 and 450 XP, improving cooldowns. Level three grants a role specialization. Paladin intercepts two breakable shots, Valkyrie pierces enemies, Cherub doubles emergency hull repairs, Ophanim expands its jamming field and Revenant increases blast radius. Wingmen are support units without independent collision or hull health. They do not occupy orb or relic slots.

Black Box reports pilot service time and contributions. Attack pilots have separate weapon rows. Automated test sessions use temporary records. Run `node test-squadron.mjs` to check recruitment, combat roles, progression and mode isolation.

### Level progression

Each of the 18 environments has five landmarks. The flight moves through Approach, Incursion, Engagement, Escalation and Confrontation. A segmented indicator shows progress. The regular track sets the pace, with a one-minute fallback when its duration is unavailable. Campaign rounds 20 and 40 use wave progress and keep their special boss sequences. Their gauntlets skip timed route choices and optional objectives.

On a timed flight, steer to one side before the countdown ends. The left route reduces enemy fire and has two pairs of obstacles. The right route adds enemy fire and a third pair, with 9 extra scrap for reaching the far side. Forever War awards score instead. Autopilot weighs route risk against hull condition, shields, the previous route and incoming threats. The position at the end of the countdown decides the path. Forever War still changes environments only during its pre-boss blend.

Shoot the marked ships or fly into the green rescue pods before the objective timer ends. The seed determines which task appears. Missing it leaves the boss at its usual strength.

| Optional objective | Effect on the next boss |
| --- | --- |
| Break relays | The main attack timer runs 10% slower. |
| Sink tenders | One fewer replacement arm, or 15% less starting turret health on Mortal. |
| Rescue scouts | 8% less hull health. |

Rock, ice and armored debris block ordinary shots from both sides. Break them to open firing lanes. Passing close to an obstacle pushes the fighter sideways, except during a battlefield event or a marked battery attack. The large shadow before a boss arrives is a warning and takes no damage.

Galactic War records prior sorties per system in the pilot's browser, separately for each solo campaign and shared season. Return flights show wrecks. Losses slightly accelerate enemy patrol fire, up to 5%, until a win. A completed objective reduces the number of targets needed on future visits by one. Liberated neighboring supply routes send allied patrols that slow enemy fire on approach. These effects stay local to that pilot. Territory, influence and siege credit still use the existing map rules.

Run `node test-director.mjs` and `node test-galaxy-mastery.mjs` to check encounter timing, branching, cover, boss rewards and battlefield history.

### Cinematic encounters

Four locations have signature sequences. The hangar and the approach indicator identify the encounter. Their effects follow the current environment, including Galactic War systems and the pre-boss blend in Forever War.

| Location | Encounter | What to watch for |
| --- | --- | --- |
| Cathedral Graveyard | The Last Procession | Blue light in a hangar signals a launch. Watch for a fixed amber firing lane beneath the dreadnought. Its fractured rose window opens around the incoming flagship. |
| Shattered World | Planetary Collapse | Break through debris, then watch the plates separate as the core bursts. The fragments during the boss entrance are visual effects. |
| Dying Sun | The Final Dawn | A solar flare bends ordinary fire. Enemy pilots try to escape the two ejections. The flagship rises through the solar limb. |
| Event Horizon | The Point of No Return | A gravitational collapse peaks before the boss appears. Wreckage stretches along the disk as the flagship emerges. |

The flight's existing enemies supply the cathedral hangars. The flare and collapse use existing hazard slots on timed flights. Boss entrance animations stay inside the usual invulnerability window. The game falls back to its standard entrance when the carrier artwork is unavailable.

Run `node test-encounters.mjs` to verify launch counts, fixed battery lanes, difficulty budgets, encounter handoff and the artwork fallback.

### Weapon effects and wreckage

Open **Inspect** in the hangar and select **Test fire** to preview the equipped weapons. The same high-resolution artwork appears during combat. Incoming rounds with four white brackets can be intercepted. The brackets turn amber as a mine arms. All trails, exhaust, sparks and debris are visual effects. The original collision shapes determine hits.

The final blow splits fighters and flagships into pieces of their own hull. Fractured armor, secondary explosions and a collapsing core follow the boss cinematic clock. Reduced motion suppresses flying wreckage and camera shake. The player breakup still lasts ten seconds.

Run `node test-effects.mjs` to check effect lifetimes, reduced motion, draw state, cache limits and projectile rendering.

### Boss entrances and graphics

Open **Graphics** on the title screen or pause menu, or use the sliders button beside Solar Scrap in the hangar. Changes apply immediately and are saved in this browser. **Restore defaults** returns to Auto, a 60 FPS limit and the device's motion preference.

| Render quality | Canvas pixel ratio limit | Animated scenery | Particle budget |
| --- | ---: | --- | ---: |
| High | 2 | Every rendered frame | 520 |
| Balanced | 1.5 | Up to 30 FPS | 340 |
| Low | 1 | Up to 20 FPS | 180 |

**Auto** starts at High. It steps down after two consecutive slow one-second samples and steps back up after eight healthy samples in flight. A fixed preset locks the tier. **Show FPS in flight** displays rendered frames and the active tier. Choose a limit of 30 FPS, 60 FPS or the display refresh rate. Simulation updates remain at 60 Hz. Ships, projectiles, attack warnings and collision hazards draw on each rendered frame, including during Forever War scenery blends.

Each flagship emerges through its own animated crest. The four environmental arrivals use their existing launch points. Capital groups enter together. The reveal and unfolding hangars follow the original invulnerable approach, so the first attack stays on its existing schedule. Turn off **Cinematic boss entrances** to use the short announcement. **Reduced** motion uses this shorter presentation and disables camera shake. The camera shake setting is also available separately.

Run `node test-presentation.mjs` to check frame pacing, adaptive quality, cached scenery, reduced motion and the handoff to combat.

## Rival Ace

On **Archangel** and **Seraphim**, Azrael intercepts you after every fifth level's boss. A gauntlet triggers one duel after its last ship falls. You keep your current hull, shields and loadout. Dodge the opening pass, let him close from behind, then reverse to get your guns on target. Pause during a duel to see the controls.

| Input | Maneuver |
| --- | --- |
| A or D | Dodge left or right. Hold to steer. |
| AA or DD | Barrel roll in that direction. |
| AD or DA with Azrael behind you | Start a Split S. Follow four alternating prompts on the gold beat to pull into Scissors and earn the longest firing window. |
| WW | Engage afterburner for 2.8 seconds. |
| WW again during afterburner | With Azrael behind you, loop onto his tail. |
| Hold S during afterburner | With Azrael behind you, brake for 0.3 seconds to force an overshoot. |

Touch controls use the same sequences. Autopilot handles reversals and lets you take over. With manual gunnery, hold Space or Fire when you have the shot.

Azrael matches your highest equipped weapon level, including orb weapons. He learns your dodge direction and favorite reversals across encounters in a run. Each 10% of hull lost increases his speed and triggers a purple phase shield. It lasts 1.5 seconds on the first encounter and gains half a second per return. He retreats at 10% hull. A new run resets his history.

**Survive for 1:50.** The countdown covers the first pass through Azrael's departure. His reactor burns through one segment of hull at a time. Concentrating fire on him forces earlier phase shifts and jams his wing guns for the rest of that segment. He can still fire his center gun. If you lose your ship, the duel ends immediately.

| Level | Duel in the Heavens | Azrael's ship |
| --- | --- | --- |
| 5 | A Breath Before the Dive | Ashwing |
| 10 | Black Halo | Thorn |
| 15 | Black Halo II | Wraith |
| 20 | Final Dual II | Herald |
| 25 | Final Dual | Eclipse |
| 30 | A Breath Before the Dive | Revenant |
| 35 | Black Halo | Penumbra |
| 40 | Black Halo II | Aphelion |

After level 20, look for the rotating broken halos on Azrael's rebuilt wings. Expect lateral feints and wider salvos. Final Dual II plays only at level 20. The four regular duel tracks continue to rotate after level 40, starting with Final Dual at level 45.

The browser fits each full track to the encounter with pitch preservation. Pausing or opening the Forge holds the duel and its music. Muting keeps the track in sync. The timer runs even when audio is unavailable.

Run `node test-rival.mjs` to check encounter gates, maneuvers, phase shields, music selection, timing and evolved returns.
