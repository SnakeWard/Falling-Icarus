# Falling Icarus

An angelic Gothic space shooter with modular starfighters, weapon mastery and evolving enemy formations.

## Play

Download and extract the repository, then open [falling-icarus.html](falling-icarus.html) in a modern browser. Keep the eight MP3 tracks beside the HTML file. No build step is required.

Choose Mortal, Guardian, Archangel or Seraphim. Higher difficulties add enemy rows and reduce supply drops while increasing score multipliers. Defeat the level 20 boss to unlock Evolve.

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
