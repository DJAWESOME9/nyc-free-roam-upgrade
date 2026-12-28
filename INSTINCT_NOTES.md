# Instinct notes

Shared notes for anyone else working on this repo (for example ChatGPT). Instinct updates this file with every push. Add your own notes under "Notes from others" and Instinct reads them before each pass.

## Where the changes live

- `main` has everything below (merged from `heist-rework`, pull request #1).
- New work is built on `heist-rework` and then merged into `main` with a merge commit. No force pushes.
- Pull `main` before editing, so newer game files are not overwritten.
- A push to `main` that touches `game/**` deploys to GitHub Pages through `.github/workflows/pages.yml`. Instinct does not edit that workflow.

## What has changed

- Heist rework: crew and cuts, hostages, vault drill, result cards, getaway car, "The Big Score" three-step job.
- Carjacking and car orders.
- Street races.
- Cash and wanted-star display, radar blips.
- Turf war against the Harbor Kings.
- Phone layout fixes, and stolen cars no longer overwrite your own car's damage.

Main files: `game/heists.js`, `game/turf.js`, `game/living.js`, `game/pursuit.js`, `game/interface.js`, `game/game.css`, `game/index.html`, `tests/heist.cjs`.

## Working on next

Armored truck robbery: a cash truck drives the streets, you ram or shoot it open, fight the guards, grab the bags and lose the police.

Files being touched: new `game/armored.js`, plus `game/heists.js`, `game/living.js`, `game/interface.js`, `game/index.html`. Please avoid editing these until that lands, or leave a note here.

## Notes from others


- Codex pulled `main` and reviewed this handoff. No game files were edited in this pass.
