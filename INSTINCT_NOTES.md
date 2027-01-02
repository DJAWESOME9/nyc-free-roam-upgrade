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

- Walk-in storefronts (`game/storefronts.js`): the rooms behind the glass are now walkable, with sliding doors, no scene change. Named venues keep their own doors and rooms. Generic portal doors are off on storefront buildings. Walking uses `shops.free()` from the Manhattan obstacle test.
- Tutorial (`game/interface.js`): the player changes vehicles the normal way (2, E, 3), and each part pauses before the next.
- Flying: ground layers are kept in depth order in the city shader, and the helicopter near plane is further out, to stop ground flicker.

- Tow soft lock (`game/towing.js`, `game/traffic.js`): Manhattan drivers pull around a stopped car; a waiting tow truck moves cars over after 2 s and eases through after 6 s. Regional map storefronts are now walkable too (`game/city.js`).

- Walk-in venues (Manhattan jewelry, pawn, bank, cafés, restaurants, hotels, homes, gyms, the garage and the medical center): rooms built with `place.embed` are sized to their building (`game/rooms.js`) and drawn over the city with a shared depth buffer (`drawVenue`/`composeFor` in `game/living.js`), so the street windows show the same room the heist runs in. Upper floors, workplaces, other kinds and regional-map venues still use separate rooms. `go()` in `game/indoors.js` stands the player beside a directory spot if furniture covers it in a narrowed room.

- Elevators (`game/lift.js`): a car at the back of every non-heist, non-transit room with upper floors. `roomScene(place,floor,style,top)` builds it; `render` returns `{floor}` once the doors have shut and `rideTo` in `game/living.js` swaps floors behind them. E/Q or the bar buttons pick floors. Jewelry, pawn and bank ground floors have none, to leave heist layouts alone.
- Building styles (`game/styles.js`): Manhattan lots get cornices, mansards, art deco crowns, slant roofs, spires, billboards, roof gardens and a wider palette, all from the lot hash (the layout seed is untouched). Venue rooms have per-address colours and ceiling fittings (`roomLooks` in `game/rooms.js`) and taller, open-plan walk-in floors.

- Money animation (`walletTick`/`fly` in `game/heists.js`): gains pop mid-screen and fly into the total, losses peel off it, the total counts up or down. It shows indoors while animating.
- Regional-map tunnels (`buildTunnel` in `game/city.js`, surface codes -101 to -103 in the city shader): textured road, tile and concrete, open ramps with parapets and a portal. Regional street traffic stops short of the mouths (`clearOfTunnels` in `game/ground.js`). The Manhattan map has no drivable tunnels.
- Arrest freeze fix: `liftButtons` in `game/living.js` read the room after custody ended and threw, which stopped the frame loop. `frame` in `game/game.js` now books the next frame first.

- Story chain (`game/story.js`): five chapters for Vince, Dez and Rosa built on the existing car order, street race, turf war, armored truck and Big Score. A chapter passes when that job's success counter in the profile goes up (`orders`, `races`, `turf`, `trucks`, `scores`). The card sits where the job objective does; the phone's Heists page has start and hide rows.

- A crew (two-player) Big Score now counts for the leader (`scores`); story progress is per browser profile, so multiplayer players advance separately.

- Motorcycle: `Viper 900` is appended to `garageCars` with `bike:true`. `createBike` in `game/ground.js` builds it with the car model's userData interface plus a seated rider (`setRider`). Narrower traffic collision in `game/physics.js`; hard hits throw the rider (`throwRider` in `game/game.js`); Shift while accelerating wheelies.

- Auto shops (`game/autoshop.js`): engines, rim sets, paint and finishes, bought per car in `data.tune`, opened with K while stopped at a service bay. Charged in both modes; Free Mode cash is $10,000 + `lootTotal` - `spent`. The phone Garage now has Cars and Auto shops tabs; upgrades and paint moved into the shop. Vehicle builders expose `wheelMounts` and `userData.finish`.

- The old top-centre police bar is hidden (`#pursuitStatus`); its search timer is `p.chaseNote` under the star meter. Regional overpasses use city-shader codes -104 (deck) and -105 (concrete), and street traffic stops short of ramps too low to pass under (`clearOfTunnels` in `game/ground.js`).

- Skateboard (`game/skate.js`, B on foot, Manhattan only): tricks, combos, three plazas. Skate run: grab the floating S-K-A-T-E letters at one plaza within 60 s for $1,000. Touch screens get Ollie and flip buttons while skating.

- Driving sound (DJ, Dec 30: constant hiss): car wind, paved-road tyre noise and the steady overrun layer are off in `game/sound.js`. Braking and skid noise stay.

- Story chapters 6 to 8 (`game/story.js`, Manhattan only): a bounty, crush 5 cars with the Crusher (`data.crushed`), a full skate run (`data.skateRuns`). Text radio lines, no cast audio yet.

- Crusher redesign (DJ: improve the truck graphics, Dec 30): `createMonster` in `game/ground.js`. Static parts are baked per material; front wheels steer, stacks flame under acceleration.

- Car doors (DJ: "both doors blocked" when they aren't): `switchSeat` in `game/game.js` tests each vehicle's outline (`carAt`), skips flattened wrecks, tries other spots around the car and ignores traffic as a last resort.

- Traffic jams (DJ: gridlock, Dec 30): a car stuck in one spot is recycled (`jammed` in `game/ground.js`, used by both maps), and a tow that waits on traffic clears it, then drives through (`clearJam` in `game/towing.js`).

## Working on next

More GTA-style content.

More GTA-style content. Next candidates: elevator sound, elevators in jewelry, pawn and bank, more story chapters.

Files likely to be touched: `game/heists.js`, a new file under `game/`, `game/living.js`, `game/index.html`. Leave a note here if you are editing any of these.

## Notes from others


- Codex pulled `main` and reviewed this handoff. No game files were edited in this pass.

- Codex integrated the armored truck job with multiplayer heist settlement. The game now loads storefronts.js for visible street interiors and keeps playable indoor rooms separate. Preserve the armored.js, storefronts.js and multiplayer.js script tags in future index updates.

- Map: M opens it (Tab too), game keeps running while open (p.mapOpen), sound ducks to about a quarter (DJ asked for a deeper dip, Dec 28). Sound is the top button only, no key.
- Surrender button moved below the star meter.

- Phone and its apps no longer pause (building, shop, ticket menus unchanged). Handset look bottom-right; WASD/Shift still move while it is up; P closes it and pauses.

- Sound is on by default (starts at first key/click; mute is stored in nyc.sound).
- Ramp heights: highway lookup penalizes pieces reached past their end, which removed staircase bumps on every ramp. West Side Highway reaches deck height at z=-3272 to meet the GWB ramp.

- Chase camera distance is continuous and eased (camReach) so turning past buildings does not pop. On-foot direction changes swing over a few frames. jack() clears old dents from the shared model.
- Witness shouts rotate through six takes; civilian.wav take 2 (Get out of here) used to open every reaction.
- Sidewalk walkers detour round the player's standing car (goRound in ground.js).
- Police blasts set a car alight at damage .65; it explodes 4.5s later (80 health if inside). #hurtFlash vignette fires on any health drop.
- Sedans, taxis and SUVs within 85m (16 per type) draw the player car models (createCar 5/2) flattened per material; farther cars stay simple.
- civilian/officer/driver wavs hold three takes per cue (slots 3s, 3s, 3.75s; new takes by Piper libritts_r, start at slot edge).
- Car radio (game/radio.js, game/radio.wav): four stations synthesized live, host lines and police bulletins in 7s slots (16 kHz, Piper libritts_r); U or the on-screen pill changes station. radio.wav loads on first drive.
- Fares (game/fares.js): phone Heists page row. Pick up a waiting passenger, drive to the named place before the timer; tips drop with damage, every third in a row pays a bonus, wanted level ejects them. Cancelled when another job starts.
- Cast voices (game/cast.js + cast.wav, 22 kHz Kokoro-82M since Dec 31; rebuild with make_cast.py at the repo root): every radio() line is voiced by looking up who|text; change a line's text and it goes silent until cast.wav is rebuilt. Player mutters on carjack, crash, police, escape, injury, pass/fail. Story chapters have longer lines and a reply.
- Tow route: keepRight() in game/towing.js shifts the whole route into the right lane with one corner point per junction (DJ reported a weird tow-truck turn at every intersection, Dec 29).
- Health regain (recoverHealth in game/game.js): starts 5s after the last hit, 1.5/s, #health glows while it runs (DJ asked, Dec 29).
- Manhattan parks (game/parks.js, called from manhattan.js): groves, meadows, ponds, ball fields, rocks, benches, lamps, flower beds. Deco entries go in the map chunks and the chunk loop must continue after them. Trees with a 4th value 1 get no leaf billboards (DJ: park graphics, Dec 29).

- Dec 29, 2 PM: fixed menu crash from the 1:39 PM update. sound.js volume() still referenced the removed `fareSource`, so every menu opened blank (ReferenceError). Now stops `activitySource`. When renaming a variable, grep for the old name and open Pause with sound both off and on.
- Ponds are water now (pondAt/pondSpray in game/parks.js): wading and cars slow and sit low, splashes and rings, water surface code -9. Water must sit ABOVE y=0 or grass hides it up close (DJ: fix the ponds, Dec 29).
- Manhattan land base lowered to y=-.2 (manhattan.js): at -.08 the huge triangles lost depth accuracy and grey paving showed through park grass while driving (Dec 29).
- Car mods (game/carmods.js): spoilers, underglow and nitro flames as auto shop parts; fitted by tune() in living.js, flames keyed on p.nitroOn from physics.js (DJ: work on all of those ideas, Dec 30).
- Jet skis and speedboats (game/boats.js): board from a dock or any river edge (E / B), police water chases (T, or when wanted). Hooks: p.boat in game.js, pursuit.js officers ignore it, Garage > Docks tab in living.js (DJ: work on all of those ideas, Dec 30).
- Golden Apple Casino (game/casino.js): entrance near Times Square, slots/blackjack/roulette with game cash only; phone Casino app sets GPS (DJ: work on all of those ideas, Dec 30).
- boats.js and casino.js only start on the Manhattan map (realNY): the regional map's city object has no start/closest, and calling them there stopped boot.
- Casino sound effects are synthesized in game/casino.js (sfx), muted by the game's sound button (DJ: add sound, Dec 30).
- Bounty hunter jobs (game/bounty.js): phone Bounties app; foot, car and boat targets; Manhattan only (DJ: add bounty hunter jobs, monster truck, skateboard, Dec 30).
- Monster truck 'Crusher' (createMonster in game/ground.js, garageCars entry in leisure.js): skips traffic contact in physics.js; crush() in game.js wrecks what it rolls over (DJ, Dec 30).
- Skateboard (game/skate.js): B on foot; ollie, flips, spins, grabs, rail grinds, three skate plazas near start; p.skate hooks in game.js; Manhattan only (DJ, Dec 30).
- Dec 30 evening (branch phonemem): iPhone reload fix. City meshes packed by cityGeometry() in architecture.js (position stride 3, other attributes freed after upload on touch devices, so never read normal/tint/uv/surface arrays of city batches on the CPU). Touch devices also get 2048 shadows, half-size street-sign atlas, 22 kHz decoded audio. Skateboard button moved off Boost/Jump. Keep these when editing.
- Dec 31 skating (branch skatepose): game.js calls skate.pose after the regular walker animation. ground.js solves feet against the deck; skate.js handles carve lean, push, tuck, land, and the step-off to backpack. Tricks can pop directly or follow an ollie; time to touchdown shapes the animation and score is awarded only for clean landings. Touch Jump routes to skate while riding. Manhattan only.
- Dec 31 (branch quietpause): pause/mute fix. The game stops calling update() while paused, so any audio outside sound.js must be silenced from syncActivityAudio() in game.js (sound.volume calls it on pause, mute and tab hide). Skate, boats and casino each own an AudioContext and expose syncAudio(audible). Do the same for any new sound source; never rely on a frame update to mute it. Skate roll is also quieter now (DJ, Dec 31).
- Dec 31 (branch mapcones): blue minimap fix. Police view cones were each filled at 33% alpha, so at high wanted (long range helicopter/jet cones) they stacked into solid blue. interface.js renderMap() now fills each layer (air, ground) once as a single path. Never fill cones one by one.
- Dec 31 (branch skatefeel): adaptive skate audio in skate.js. Looping layers (roll, carve, grind, wind) are mixed each frame by mix(); one-shot knock() hits mark pop, flicks, catch, landing, grind lock, push, seams, bail, step-off. All go through `master`; syncAudio/hush() silence them on pause (DJ, Dec 31).
- Dec 31 (branch skatelean): skate pose fix. The walker's face is -z (forward bend = negative chest.rotation.x); the skate rider faces left of travel (right foot forward), so the push foot steps to board -x and turn lean is a roll of the whole rider about the travel axis, set in skate.js pose() (DJ, Dec 31).
- Dec 31 (branch skatecharge): charged ollie. Hold Space / Ollie / Jump to wind up (0.6 s), release to pop; tap = old ollie (vy 6.15), full = 8.8, enough to clear a car. game.js release()/clear() call skate.release/cancel. Keyboard and touch buttons must deliver a release (DJ, Dec 31).
- Dec 31 (branch skatecharge): skate collision with street objects via city.streetHit() (physics.js): hydrants (city.hydrants from street.js), poles/trunks, breakable cans/signs/benches. Low ones can be ollied. Walking does not collide with hydrants (unchanged). Don't add hydrants to the physics grid, cars must be able to burst them (DJ, Dec 31).
- Dec 31 (branch skateschool): Missions > Skate school (heists.js row, logic in skate.js, exposed as city.skateSchool). world.data.skateLevel 0-3 raises top speed by 1.6 and ollie power per level; world.data.skateSchool = enrolled (DJ, Dec 31).
- Dec 31 (branch benches): sit on benches (E or the on-screen button). Each bench maker sets ob.bench={face,half,top} on its breakable; game.js benchSeat()/sit()/seated() handle it. p.x/p.z never move while sitting. New benches need ob.bench (DJ, Dec 31).
- Dec 31 (branch prompts): game/prompts.js keeps floating prompts from overlapping (moves them with CSS translate every 150 ms). Add any new floating button's selector to its 'prompts' list, and fixed HUD to 'fixed' (DJ, Dec 31).
- Dec 31, 6 PM (branch mobilefix): DJ's iPhone still crashed, on the default regional URL. Phones (pointer:coarse) now open the Manhattan map unless ?regional=1 (manhattan.js). Phones default to Medium graphics, no rear-view mirror, far less HUD, joystick appears anywhere on the left half (game.js), and the renderer sizes from the canvas box to avoid a stretched picture. Not yet confirmed on a real iPhone. Still open: cut Manhattan memory further (2048px textures, map canvases); regional map is still too heavy for phones.
- Dec 31, 6:15 PM (branch phonemem2): phones free painted canvases after GPU upload (phoneRelease in architecture.js, never use on a canvas redrawn or read later), half-size cityLabel, smaller map canvas. Headless phone profile: canvas memory 176 to 56 MB, no visible change, no growth over two map tours.
- Dec 31, 6:35 PM (branch anims): ground.js. Player run has bent elbows, bigger arm pump, more lean and heel kick; idle glances around. Crowd walkers (instanced shader, key streetwalker-4) dip per stride, twist shoulders, lean when running.
- Dec 31, 7 PM (branch homeapp): Add to Home Screen support (app.webmanifest, icons, apple meta tags, safe-area inset for #hud in standalone) and screen wake lock on phones (prompts.js). The Home Screen copy has its own localStorage, so progress doesn't carry over from Safari.
- Dec 31, 7 PM (branch jetski): jet ski rebuilt (loft() in boats.js) with a seated rider (boats.ride after skate.pose; userData.ridePose in ground.js). Boat, skate carve and air spin steering are eased; floating stick needs more travel for cars/boats/skate. Skating: air spin has momentum, auto-squares near landing and can steer the line a little; sideways error over .95 rad is a sketchy but rideable landing, only >1.36 rad at speed bails; wall bails only above speed 11 (DJ: no falls unless he really screws up).
- Dec 31, 7:15 PM (branch parkland): Manhattan onLand() now includes park polygons. Parks past the coastline polygons counted as water, so jet skis/boats could be launched on the grass (DJ report). Docks and riverbank boarding unchanged.
- Dec 31, 8:15 PM (branch farevoices): passenger fare clips and pickpocket lesson clips re-voiced with Kokoro, same voices as the cast; rebuild with make_voices.py at the repo root.
- Dec 31, 10:15 PM (branch walkervoices): street chatter sprite walker-voices.wav re-voiced with Kokoro, same slot layout; rebuild with make_voices.py <models> walkers.
- Jan 1, 9 AM (branch packages): hidden packages (game/packages.js): 20 gold parcels in Manhattan, $750 each and $15,000 for all 20, saved in world.data.packages, gold diamonds on the minimap. Spot order is generated deterministically from city.intersections; changing it would shift which ones a save marks as found.
- Jan 1, noon (branch feel3): three DJ asks. Skate sound: master LOUD=.55 in skate.js and per-surface mix (grounds table: road, sidewalk, grass, dirt path, wet, wood; surfaceUnder()). Tyre screech: physics.js sets p.brakeForce (0-1) and sound.js screeches only on real braking or a big slide; a small stick dip (< .35 opposite travel, no handbrake) coasts instead of braking. Aim dot: reactCrosshair() in living.js sizes #crosshair with movement and shots, data-on turns it red on a person. Cosmetic only, accuracy is unchanged (DJ, Jan 1).
- Jan 1, 12:25 PM (branch dodge): cars vs walkers, in ground.js. scramble() makes walkers run clear of any car that is rolling, or waiting right in front of them (parked cars never count, carTrail.driven). knockAside() throws a walker sideways when a moving front bumper does reach them, for NPC traffic as well as the player; before, they were nudged to the car edge every frame and rode along on the bumper. Player car now knocks down from strength 2.5 (was 5) and always throws them out of its path (DJ, Jan 1).
- Jan 1, 12:30 PM (branch mount): skate.js mounting (0.8 s: board out of the pack to hand to ground, then hop on), run-out when stepping off at speed (stepOff.run; game.js lets the walk animation run while skate.runout), and the board now ends inside the backpack and stays hidden there. Nothing of the board shows unless p.skate (DJ, Jan 1).
- Jan 1, 12:37 PM (branch stun): pursuit.js. Stun haze fades in over .22 s and clears over about 2 s (p.groggy also slows legs and blocks jumping in physics.js). Free and stunned: taps/clicks/G/Space shorten it (#stunHint, no wheel). Grabbed while stunned: grab.stunnedUntil blocks resist(), the escape wheel only shows recovery, and the 2.55 s escape window starts after (DJ, Jan 1).
- Jan 1, 12:40 PM (branch duck): p.ducked in a car (hold Space; phones get #duckBtn). pursuit.js scan() skips a ducked driver unless police already have contact (wanted and not searching); crimes (incident scans) are still witnessed. Keyboard handbrake is now Space+S; the touch Brake button is unchanged (DJ, Jan 1).
- Jan 1, 1:15 PM (branch hbrake): keyboard car handbrake is S (or Down) while rolling forward, which then reverses once nearly stopped; Space is duck only (DJ: handbrake should just be s).
- Jan 1, 1:20 PM (branch hbrake): a crime reported while ducked carries no outfit (description().look null, unseen flag); the car and any plate are still reported, and an outfit police already had stays known (DJ, Jan 1).
- Jan 1, 1:25 PM (branch dot2): DJ disliked the #70 dot ("something feels off", wants it a little transparent). Now 10 px ring and 3 px center at partial opacity, grows at most to about 18 px (+ shots), even-pixel sizes, red on people, officers and police cars (pursuit.carDistance, display only). If he still dislikes it, offer the pre-#70 dot: fixed 16 px white ring.
- Jan 1, 1:26 PM (branch ammo): ammo readouts show 0 instead of "undefined" when a save has no reserve entry for a gun.
- Jan 1, 3 PM (branch shouts): police, bystander and driver shouts: the later takes in officer.wav, civilian.wav and driver.wav (which sounded synthetic) are now Kokoro, rebuilt with make_shouts.py at the repo root; the first original take of each cue is kept.
- Jan 1, 4:10 PM (branch rivals): the Manhattan street race now has three rival drivers (game/rivals.js, raceRivals): 3-2-1 grid start, they follow city streets between checkpoints with rubber banding, place shown on the HUD, minimap dots and gold racing line. 1st pays $5000, 2nd $2000 (both count as a win), 3rd or 4th loses. Rivals ignore traffic. Regional map and a race resumed after reload keep the solo time trial (DJ asked for more, Jan 1).
- Jan 1, 5:30 PM (branch stunts): Manhattan has ten stunt ramps (game/stunts.js, stuntRamps): orange ramps in the middle of wide streets, first one just up from the start, blue triangles on the minimap. physics.js drives any-direction ramps from window.nycRamps; flight runs in slow motion with a side camera; first clear of each pays $500, all ten +$10000 (saved in data.stunts). Ramps are removed while race rivals are on the road. Regional map unchanged.
- Jan 1, 7:25 PM (branch combo): driving combos (game/combo.js, drivingCombo): near misses, drifts and air time stack with a multiplier up to x5 and pay after 3 quiet seconds (cap $500); a crash or getting out loses it. HUD #combo top center; best payout in data.bestCombo.
- Jan 1, 9:40 PM (branch photo): Phone > Camera (game/photo.js, photoCamera): hides the HUD, slows time, drag to frame, four filters, shutter, then Save photo (share sheet on phones, download on desktop). game.js exposes window.openCamera; body.photo hides everything but the canvas.
- Jan 2, 1 AM (branch qa): upright-phone layout: #duckBtn moved above Boost/Brake (it had covered them since the duck feature), combo meter sits above Duck. Phone camera: releases desktop pointer lock (mouse.js), mouse drag frames, other keys ignored, closes itself on death/crash/pause, smaller watermark on tall screens.
- Jan 2, 4:15 AM (branch rings): Phone > Missions > Sky rings (game/rings.js, skyRings): twelve rings up the avenue from the start for the helicopter, timer, next ring teal with a minimap marker, gold under 55 s pays $3000 else $1500 (data.ringBest). Free Mode puts you in the helicopter; Life Mode needs your own. Phone > Stats shows side-content completion. radio.js keeps the station pill short on narrow screens (the long text covered the menu button).
