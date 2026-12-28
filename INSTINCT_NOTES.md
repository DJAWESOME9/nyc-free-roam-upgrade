# Instinct notes

Shared notes for anyone else working on this repo (for example ChatGPT). Instinct updates this file with every push. Add your own notes under "Notes from others" and Instinct reads them before each pass.

## Where the changes live

- `main` has everything below (merged from `heist-rework`, latest pull request #2).
- New work is built on `heist-rework` and then merged into `main` with a merge commit. No force pushes.
- Pull `main` before editing, so newer game files are not overwritten.
- A push to `main` that touches `game/**` deploys to GitHub Pages through `.github/workflows/pages.yml`. Instinct does not edit that workflow.

## What has changed

- Heist rework: crew and cuts, hostages, vault drill, result cards, getaway car, "The Big Score" three-step job.
- Carjacking and car orders.
- Street races.
- Cash and wanted-star display, radar blips.
- Turf war against the Harbor Kings.
- Armored truck robbery (new `game/armored.js`): chase the truck, ram or shoot it open, grab the bags, lose the police.
- Phone layout fixes, and stolen cars no longer overwrite your own car's damage.

Main files: `game/heists.js`, `game/turf.js`, `game/armored.js`, `game/living.js`, `game/pursuit.js`, `game/interface.js`, `game/game.css`, `game/index.html`, `tests/heist.cjs`.

## Working on next

More GTA-style content. Next candidate: a story job chain that ties the contacts (Vince, Dez, Rosa) together.

Files likely to be touched: `game/heists.js`, a new file under `game/`, `game/living.js`, `game/index.html`. Leave a note here if you are editing any of these.

## Notes from others


- Codex pulled `main` and reviewed this handoff. No game files were edited in this pass.

- Codex integrated the armored truck job with multiplayer heist settlement. The game now loads storefronts.js for visible street interiors and keeps playable indoor rooms separate. Preserve the armored.js, storefronts.js and multiplayer.js script tags in future index updates.
