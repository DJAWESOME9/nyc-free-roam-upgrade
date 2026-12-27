# NYC Free Roam Upgrade

[Original hosted build](https://nyc-free-roam-harbor-8d72.gleis-securi-9529.chatgpt.site/?manhattan=1) · [Play the local upgrade](http://127.0.0.1:8726/?manhattan=1)

See [[Local build]] for changes, tests and known limitations. The local game is in the game folder. The original site is unchanged.

All ten areas below are required. The first four sections capture specific player feedback. The suggested tests describe how to evaluate future changes. Exact timings and tuning are still open.

## Building variety and rendering cost

- [x] Capture street, avenue and skyline reference views at Fifth Avenue and West 38th before changing the building models.
- [x] Replace repeated shop strips with a mix of arched entrances, glazed lobbies and varied shopfronts. Add depth to upper floors and vary the skyline.
- [x] Compare the same three camera views after the work and check roof collision heights. All 68 nearby stepped buildings passed the center and terrace checks.
- [x] Remove duplicate Manhattan rooftop and fire escape geometry. Raise the drawing distance as the player gains altitude.
- [x] Check Manhattan shop lighting at night and the shared ground floors in regional NYC. See [[Local build#Fifth Avenue building comparison]] for matched images and timings.
- [x] Recheck daytime and evening rendering after reducing regional geometry. The daylight scene used 40% fewer triangles at Fifth and 38th.
- [ ] Check for distant scenery popping in on fast flights and at waterfront approaches. Review repeated shop names outside Midtown.
- [ ] Measure sustained frame rate on hardware while driving through several neighborhoods.

## Rendering, towing and heists

- [x] Add asphalt erosion noise, clear-coated PBR car paint, reflective glass and metal, animated water displacement and matching wave normals.
- [x] Add atmospheric scattering and volumetric clouds with a simpler sky on Low. Inspect street, river, rain and flight scenes in Chrome.
- [x] Add independent motion blur and color grading controls. Honor reduced motion for the blur default.
- [x] Thin the parked vehicle GPS ring and make it translucent. Check the Drive key toggle in both modes.
- [x] Check cab and load clearance, yield to crossing pedestrians and vehicles, and let stopped drivers pull aside when clear. Test at 4× speed, on different decks and through unloading in Manhattan and regional NYC.
- [x] Let players plan a target, compare bag space and collection times, switch loot and track the exit. Check the vault dial, jewelry case, clerk handoff and police response.
- [x] Prevent payout while dispatch is pending. Verify one reward after escape and no reward on an indoor arrest.
- [ ] Test a permanent road closure with no safe passing lane. Add route recalculation if needed.
- [ ] Test long flights and heavy rain on hardware graphics. Compare frame times across all three quality levels.
- [ ] Play through every jewelry and pawn branch on touch controls.

## Aircraft and police searches

- [x] Require a landing and a stop before Walk or Drive can leave an aircraft. Check the keyboard and mode button while airborne, and a jet rolling at 18 m/s.
- [x] Leave the aircraft where it landed. Test a ground helicopter, rooftop helicopter and jet. Verify a route back using 3, walking or driving, and board the parked aircraft with 3 or E.
- [x] Prevent automatic missile launches when taking off. Test five stars without firing and require aircraft weapon use, visibility and a lock warning before return fire. Check interrupted sight and landing.
- [x] Record the appearance and position at the time of a report. Test a getaway before dispatch and check that police reach the scene before widening their search.
- [x] Check close detection from behind, cover, outfit changes and hair changes across wanted levels.
- [ ] Check parked aircraft exit clearance on narrow roofs and all five plane types. Check multi-block police routing around blocked approaches.

- [x] Send a destroyed helicopter or plane to the normal hospital sequence. Clear pursuit and incoming police missiles immediately. Test shootdowns and hard helicopter impacts in both modes on both maps.
- [x] Require 1.2 seconds of uninterrupted sight on the same target. Show progress and pulse the locked sight. Verify loss of progress on obstruction and target changes.
- [x] Limit missile steering and give police aircraft evasive turns with a cooldown. Verify a stationary hit and a crossing miss.
- [x] Frame helicopters and planes lower in the chase view. Inspect level and steep aim from a helicopter, fighter and jumbo jet.
- [x] Improve road visibility at altitude. Compare the old and new camera at 720 m, check 360 m and restore the normal camera on foot on both maps.
- [x] Extend search times, require continuous recognition and show spotting progress. Test an interrupted sighting and all five escape timers in both modes.
- [ ] Review lock difficulty against live pilots at maximum speed, close zoom and on touch controls. Check airport takeoff and steep banking near tall buildings.

## Street encounters and controls

- [x] Require a witness before a police call. Check an empty street, an alarm alone, an obstructed view, a downed bystander, someone facing away, a civilian looking directly at the incident and a patrol.
- [x] Have cruisers brake, keep a following gap and let officers step out. Check tackling at one star, a stun at two and gunfire at four.
- [x] Add eight spoken officer commands and eight civilian reactions. Prevent overlap and stop playback on pause or mute.
- [x] Let pedestrians freeze or run from crime. Test both behaviours in the same crowd.
- [x] Toggle crouch with Ctrl. Verify it stays active after releasing the key and turns off on the second press.
- [x] Shorten the jump arc, bend the knees and absorb the landing. Track the shadow at ground height during the whole jump.
- [x] Make civilians flinch, flee or freeze when directly threatened with a gun. Check cover from a wall and parked vehicle and confirm there was no ammo use or injury.
- [x] Keep the player visible when backing against an interior wall. Enter West End Coffee from the first-person street camera and inspect the interior in Chrome. See [[Local build]].
- [x] Correct ambulance orientation and slow the response. The Midtown treatment test now takes 57.42 simulated seconds. Check eight incoming headings, bends, slopes and the return trip.
- [x] Test medic and ambulance hits with mouse fire. Add impact feedback and health readouts for the ambulance.
- [x] Add bullet travel time, drop and distance-dependent impact strength. Use hit height and direction for pedestrian fall animation. Verify a grazing hit causes a limp and a second hit causes a fall.
- [x] Animate a grenade release, arc, bounce and timed explosion. Switch weapons during flight.
- [x] Track traffic tire, glass, engine and body hits separately. Test lateral pull and deceleration, and re-enter a parked personal car with a punctured tire.
- [x] Test a stalled car, both lanes blocked, a blocked intersection exit and regional traffic with a parked car, cruiser and tow truck on another deck.
- [ ] Check more doorway camera angles. Review moving targets across both maps and damage on special vehicles.

## Street and interior playtest

- [x] Keep the reticle centered and ease the camera and weapon back after firing. Check aim, sustained fire, reduced motion and recovery at 30, 60 and 120 Hz.
- [x] Increase base sprint speed from 7.5 to 8.25 m/s. Turn the legs toward sideways travel while keeping aim independent. Recheck planted shoes during diagonal and lateral sprints.
- [x] Press E to open the street doors, see the entrance and walk across the threshold. Show the player in third person inside. Face the lobby doors to walk back out. Check all 41 named Manhattan entrances and fix the oversized interior lintels.
- [x] Hold Gear on touchscreens and slide to select. Check portrait and landscape touch input in Chrome emulation.
- [x] Call Harbor Towing on a live phone, review the fare, hang up without paying or dispatch one truck. Verify Manhattan reloads and a revised pickup fare.
- [x] Toggle car directions with 2 while away. Check that approaching the vehicle leaves directions visible and that canceling or boarding restores the previous destination.
- [x] Replace the boxy pursuit model with a marked patrol sedan. Detail the light bar, push bumper, grille, wheels, pillars, antennas and side stripes. Inspect front and rear geometry.
- [x] Delay ambulance dispatch, lengthen the approach and follow the street route to the hospital. Simulate a 600 m follow and confirm that the ambulance remains at the hospital while nearby.
- [x] Make ambulance and paramedic hits register separately. Interrupt treatment, report the incident and keep a destroyed ambulance as a wreck.
- [x] Recheck the regional tow call on the Brooklyn Bridge deck. Confirm transport resumes after a refresh and charges one fare.
- [x] Inspect the marked patrol sedan in a Chrome pursuit. Check separate ambulance and medic hits, interrupted treatment and departure beyond 155 m.
- [x] Keep the player visible on the regional mall stairs. Check all ten flights in both directions across six malls and walk through all ten side entrances. Verify indoor movement and stopping.

## Live weapon wheel

- [x] Hold Q and move the mouse or scroll to choose a weapon. Release to equip through the existing draw and holster animations. Keep movement, traffic and the simulation running at normal speed.
- [x] Check mouse capture, steady aim, movement, holstering, blocked shots while selecting, a reload finishing with the wheel open and an unowned Life Mode selection leaving cash and inventory unchanged.
- [x] Keep Gear available for purchases on the phone. Keep Q as descend in flight.
- [ ] Check the touch selector on a physical phone.

## City and gameplay playtest

- [x] Add rooftop tanks, cooling units, fire escapes and awnings near the player. Unload distant batches. Test helicopter clearance over a water tower.
- [x] Route from Midtown to all 41 named Manhattan venues. Open the ten new interiors and test direct elevator selection.
- [x] Save décor by address. Test a starter business, an upgrade, earnings collection and persistence after refresh.
- [x] Verify ambulance arrival, flashing lights, siren state, treatment, stretcher loading, departure and distant cleanup. Check traffic yielding with police and an ambulance present.
- [x] Add a remappable horn and rain ambience. Verify rain gain, mute, pause, resume and migration of previous key bindings.
- [x] Measure foot contact during walking, sprinting, reversing, strafing, diagonal movement and stopping on level ground.
- [x] Route the medic and stretcher around the ambulance and a parked car at three different angles.
- [x] Check planted foot height on side slopes and stairs in both directions. Measure CPU updates over a 4 km Manhattan route with drawing disabled.
- [x] Sample full rendered frames over 4 km with traffic, rain and headlights in software WebGL. See [[Local build]] for timing limits.
- [ ] Repeat on hardware graphics and measure continuous frame pacing.
- [x] Vary engine tone, gear spacing and exhaust across ten personal cars and four work vehicles. Check motor pitch and exhaust output in Chrome.
- [x] Muffle outdoor sounds indoors and in the cabin. Check rain, siren and city levels on the street, in a car, indoors and back outside.
- [ ] Listen to the mix in heavy traffic and compare cabin, street and indoor levels.

## Car handling

- [x] Ease into acceleration and boost. Keep brakes immediate and reset power on direction changes.
- [x] Reduce steering sensitivity at speed and return the wheel to center quickly on release. Keep the camera heading independent.
- [x] Test all ten personal cars at 120 and 240 physics steps per second. A 100 ms steering input after two seconds of acceleration in the Comet GT changed heading by 0.68° at the end of the input, previously 1.66°.
- [x] Filter slight thumb drift and test analog steering and reverse in portrait and landscape touch emulation. Run dry and wet steering, lane changes, braking and reverse parking inputs across ten car models.
- [ ] Compare parking and wet cornering on a physical phone against keyboard driving in traffic.

## Life Mode repair shops

- [x] Require the damaged car to be stopped at a repair shop before payment. Keep instant repairs in Free Mode.
- [x] Replace remote Life Mode repairs from R, the condition meter and the Garage app with shop directions and an estimate.
- [x] Keep damage, dents and flat tires when redelivering the same car or switching modes. Keep the work fleet separate.
- [x] Quote a paid tow for disabled Life Mode cars. Check the wallet before dispatch and charge once.
- [x] Animate truck arrival, reversing, wheel lift, transport along the road network and unloading. Keep the car damaged until the player approves a separate repair.
- [x] Test insufficient funds, seat and mode locks, 4× transport, arrival and separate service billing. Test trips cost $175 to West Side Motors and $307 to Flatbush Motors.
- [x] Save paid tow progress and resume after a page refresh. Chrome restored the truck and car positions at dispatch, hookup, transport and unloading. Arrival restored the unpaid estimate. Only one tow charge appeared. A separate regional test restored a 4.1 km trip in progress and completed delivery to Flatbush Motors for one $307 charge.
- [x] Winch a stranded car toward the road and check available space on both sides. Simulated wide and narrow pickups passed all six stages, including a mid-winch restore.
- [x] Leave a gap behind a recovery truck and resume once it clears. Added a traffic regression test.
- [x] Hold at a congested Manhattan intersection. Check alternate winch angles and fully blocked paths in a simulated alley. Test tow and bus vehicle settings through pickup, restore and delivery on both maps.
- [ ] Check additional blocked intersections on regional roads and visually inspect work vehicle clearances during a live shift.
- [x] Check a moving car cannot receive service. Confirm a 56% damage and flat tire repair costs $454 before discounts.
- [x] Reload preserved dents, damage and tires on both maps. Tested service at West Side Motors and Flatbush Motors in isolated Chrome sessions.

## Desktop camera and controls

- [x] Hide the pointer during focused gameplay. Move the mouse to look up, down and around. Center aim on the reticle, including recoil.
- [x] Strafe with A and D on foot and keep the camera heading steady while steering. Chrome measured a 22.4° car turn after the handling update with no change in view heading.
- [x] Return the pointer in menus or while holding Alt. Test Gear, Alt, right-click centering and control conflicts.
- [ ] Check pointer capture in the embedded browser and on a second desktop platform. Check touch gestures on a real phone.

## Playtest pass 2

- [x] Measure camera movement during entry and exit. Check car condition after walking away.
- [x] Review sampled walking and sprinting frames, mouse aim and control conflicts in Chrome. See the later level-ground tests above.
- [x] Check empty streets, civilian reports, officer detection and alternating red and blue flashes. Both cruiser and traffic wrecks passed persistence, obstruction and distant cleanup checks.
- [x] Route from Fifth and West 38th to all 31 named venues. Opened 14 building interiors and exercised the elevator controls in a browser test.
- [x] Test conflict warnings and default restoration. Interrupting a reload by swapping left the original magazine at 11 rounds.
- [x] Confirm red light behavior at the exact stop line, first-person sleeves and final walking pose.

### New findings and requests

- [x] Exploded cars should leave stationary wrecks that block movement. Test nearby persistence and distant cleanup.
- [x] Animate reloads, drawing, swapping and holstering in first and third person. Check interruptions and ammunition counts.
- [x] Fix the walker appearing in the car after re-entry. Restore visibility after water reflections. Chrome confirmed the walker was hidden in Drive.
- [x] Blend seat camera positions. Maximum movement at 30 Hz dropped from 4.08 m per frame to 0.21 m on exit and 0.22 m on entry.
- [x] Remove the car gun mounts, heat meter and separate firing system. Keep the aircraft weapon selector and heat meter.
- [x] Shoot from the side window with the equipped firearm. Share ammunition, reloads, recoil and firing intervals with walking. Show the hand, weapon, flash and a short tracer.
- [x] Check holstered, bat and grenade inputs, switching guns, repair after holstering and magazine counts across seat changes.
- [x] Stop street pedestrians from recovering two seconds after gunfire. A controlled Chrome hit test checked a window origin 1.26 m off center and confirmed the pedestrian was still down after six seconds.
- [x] Keep injured storefront visitors visible during their fall. Minor impacts still allow recovery.
- [ ] Review hand placement across every vehicle model, including work vehicles. Test passenger-side firing on a phone.
- [x] Review distant cleanup for injured pedestrians and response by emergency services.

## Police response and patrol cars

- [x] Stop automatically triggering a pursuit the instant the game registers a crime. Separate the incident, detection, dispatch and arrival of officers.
- [x] Give responding police cars flashing emergency lights and audible sirens. Make the source easy to locate as a car approaches, passes and recedes. Return to ordinary patrol behavior when the response ends.

**Suggested test** · Repeat the same offense on an empty block, near pedestrians and in front of a patrol. An unwitnessed incident should not automatically reveal the player’s location. A witness report should take time. An officer who sees the event can react sooner. Check that responding cars flash with sound muted and that sirens respect the sound toggle.

## Getting out of a car

- [x] Animate the character opening the door, stepping onto the street and closing the door. Keep the camera continuous through the transition.
- [x] Leave the same car where the player parked it, facing the same direction. Preserve its paint, upgrades, damage, flat tires and disabled state.
- [x] Let the player walk away, return and get back into that car without resetting or duplicating it.

**Suggested test** · Damage a car, park at an angle, get out, walk several blocks and return. Verify its position and condition before and after re-entry. Try parking beside a wall and check that the character can exit safely without clipping through it.

## Walking and running

- [x] Improve walking and running poses. Match stride length and cadence to travel speed, plant feet without sliding and coordinate arm swing with the opposite leg.
- [x] Smooth the transitions between standing, walking, running, turning and stopping. Show weight shifting as the character accelerates, brakes or changes direction.

**Suggested test** · Watch from the side and behind while walking, sprinting, making a tight turn and stopping abruptly. Check foot contact, body lean and transitions at each speed.

## Weapon aiming, recoil and controls

- [x] Aim with the mouse. Shots should travel toward the point under the cursor or reticle, even when the character faces a different direction. Nearby cover should still block shots.
- [x] Give each weapon its own recoil strength, kick direction and recovery time. Show the effect on aim so the player can compensate during sustained fire.
- [x] Make the left mouse button the default for shooting. Leave G unbound from shooting unless the player assigns it.
- [x] Let players remap keyboard and mouse inputs in the Controls menu. Show current bindings, flag conflicts, save changes across sessions and offer a reset to defaults.

**Suggested test** · Aim at targets at different heights and distances. Compare single shots and sustained fire across weapons. Confirm that clicking menus never fires a shot. Rebind fire to G, reload and verify the change, then restore defaults and verify left-click fires again.

## Required improvements

1. [ ] **City realism** — Add recognizable landmarks, detailed storefronts, rooftop equipment, fire escapes and more accurate building heights.
2. [ ] **Traffic** — Let cars travel across multiple blocks, turn at intersections, obey signals, change lanes and react to accidents and emergency vehicles.
3. [ ] **Driving physics** — Improve suspension, weight transfer, vehicle-specific handling, drifting and crash damage. Make off-road grip work in Manhattan.
4. [ ] **Graphics** — Add dynamic shadows, reflections, more convincing nighttime lighting, rain, fog and wet roads.
5. [ ] **Pedestrians** — Have people cross streets, enter buildings, respond to nearby vehicles and gather in busy areas. See [[#Walking and running]] for player movement.
6. [ ] **Audio** — Vary vehicle sounds and add city ambience, horns, sirens and environmental effects. See [[#Police response and patrol cars]].
7. [x] **Navigation** — Respect one-way streets when driving, preserve two-way walking where appropriate, improve turn instructions and make destinations easier to find.
8. [ ] **Gameplay** — Expand careers, property ownership, vehicle customization and progression. See [[#Getting out of a car]] for vehicle persistence.
9. [ ] **Performance** — Load fine detail near the player and reduce updates for distant objects. Preserve parked vehicle state when unloading scenery.
10. [x] **Interiors** — Open more buildings to players, including apartments, restaurants and garages. Add working elevators.

## Baseline findings from the original published Manhattan code

These observations describe the original release. See [[Local build]] for local playtest results.

| Area | Current behavior and follow-up |
| --- | --- |
| GPS | Of 13,254 non-path road records, 9,636 carry a direction flag. `navigation.js` connects both ends in both directions. Check wrong-way routes, including destinations on the same block. |
| Traffic | `manhattan.js` creates individual straight routes. `ground.js` wraps cars back to the start of each route. Verify continuous travel through intersections. |
| Buildings | `manhattan.js` varies building heights randomly by location. Start with recognizable skyline landmarks and street-level details around busy routes. |
| Driving | `physics.js` uses elevation differences to detect off-road surfaces. Manhattan’s flat land makes this ineffective. Check grip on pavement, grass and sidewalks. |
| Racing | `shifts.js` sets race times using straight-line distances between gates. Use drivable route lengths and test detours around one-way streets. |
| Saves | `living.js` stores profiles in browser storage. Clearing site data can erase progress. Consider save export and restore. |
| Sound | `sound.js` starts muted. Press **M** or tap the speaker icon. Existing synthesized effects include engines, tire skids, rotors, wind, footsteps, impacts and explosions. |

The published scripts were readable. Access to the original editable project and permission to publish to the same URL remain unconfirmed.
