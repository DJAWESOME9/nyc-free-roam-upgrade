# NYC Free Roam • Local build

[Play Manhattan](http://127.0.0.1:8726/?manhattan=1) · [Play regional NYC](http://127.0.0.1:8726/) · [[To Do]]

Open **Play NYC.command** in Finder if the server has stopped. Keep its Terminal window open while playing. The server only listens on this Mac and serves the game folder. Local progress and controls are separate from the original hosted game. Use the same browser profile and address to keep local saves.

## Mac app

Run **Build NYC Mac App.command**, then open **Builds/NYC Free Roam.app** in Finder. You can move the app to Applications and pin it to the Dock. The native window uses WebKit and loads the bundled game through a private loopback server. It plays offline and has no Chrome dependency. Rerun the build script to package later game changes.

The first launch opens **Fifth and 38th in the Rain**. Reopen it from the **Game** menu, or choose **Continue Manhattan** for your ordinary save. The showcase starts at 7:05 PM with rain, scanned asphalt and brick, wet-road reflections, fog-lit headlights, imported sedans, brighter shopfronts, and up to eight nearby rigged pedestrians. Pedestrians outside the showcase use the regular crowd. The preview does not write your saved position.

To bring over browser progress, run **Play NYC.command** and open [Save Transfer](http://127.0.0.1:8726/save-transfer.html) in the Chrome profile you used to play. Select **Export** and copy the selected text. In the Mac app, choose **Game → Save Transfer**, paste the text, and select **Import**. The app and browser save separately after the transfer.

## Shared city multiplayer

From this folder, run `node server/city.cjs` with Node.js 20 or newer. Open [Manhattan multiplayer](http://localhost:8737/?manhattan=1) and choose **Multiplayer → Connect** (hold Alt to show the cursor on desktop) with a blank code to create a city. Friends on your local network open `http://<host LAN IP>:8737/?manhattan=1` and enter the displayed code. Everyone needs to open the same map. Keep the host running for the session.

The server uses built-in Node modules and runs on your own computer without hosting fees or subscriptions. It defaults to eight players per city. Start it with `NYC_CAPACITY=32 node server/city.cjs` to try a larger session. The 32-player setting has passed admission checks and still needs a full gameplay load test. To bind only to this computer, start it with `NYC_HOST=127.0.0.1 node server/city.cjs`.

Nearby players appear as cyan markers outdoors. Separate players and crews can run bank, jewelry, and pawn shop jobs at different locations at the same time.

### Two-player heists

1. Join the same city. In the Multiplayer menu, leave **Crew code** blank and choose **Connect to crew** to create a crew. Give your partner the displayed code.
2. The leader starts a robbery normally and collects the loot. The partner stays outside for pickup. The crew HUD shows the shared bag total and distance to the pickup when the leader exits.
3. The leader gets into the marked getaway car and stops for the partner. The partner walks up and selects **Board getaway car** or presses the interact key. The leader drives both players away and clears the police. The server divides the bag evenly and gives an extra dollar to the leader if the total is odd.

Each crew reserves its job location until it ends. The leader runs the interior, and the other player has the passenger role. Shared indoor interactions and citywide NPC simulation are future work. Cities, crews, active jobs, and unclaimed payouts live in server memory. Claimed payouts are saved in the receiving browser's current profile.

### Player combat

In a shared city, on-foot firearms can hit other players outdoors. Defeated players respawn at the hospital with brief protection. A PvP kill transfers 10% of the defeated player's carried Life Mode cash, rounded down and capped at $500, to the winner's Life Mode wallet. Free Mode players carry no cash to lose. Bank balances are separate from the transfer. Seated crew passengers and airborne players are outside the current PvP hit rules.

A player killed during an outdoor heist getaway drops their bag. Approach it on foot and use the interact control to pick it up. The pickup triggers three wanted stars. To cash in, clear the police and move at least 75 m from where you picked up the bag. Anyone nearby can claim a dropped bag, and a carrier killed during the chase drops it again. Unclaimed bags expire after three minutes.

Run `node --test tests/multiplayer.cjs` to verify both capacity settings, nearby snapshots, concurrent job reservations, boarding, and split payouts.

## Fifth Avenue building comparison

Open [the comparison in a browser](Playtests/Fifth%20Avenue%20comparison.html). Drag the divider to compare three matched camera views at West 38th. Evening shows the current build at 7:12 PM.

![[Playtests/FifthStreetBefore.jpg|400]] ![[Playtests/FifthStreetAfter.jpg|400]]

Manhattan now uses stepped towers, contrasting podiums, projecting window bays, terrace railings, vertical signs and striped canopies. Both maps use the expanded collection of shop and lobby designs. Building fronts and interiors are procedural. A decorative sign does not guarantee an enterable business. The changes preserve the street layout and the two existing landmark towers.

### Chrome playtest

At Medium quality and an 800 × 500 viewport, the same three daylight views produced these results. Figures are medians of three static draws after warming up each view, using Chrome software rendering with a pixel readback. The timings exclude simulation, mirrors, post-processing and interface updates. They do not predict live hardware frame rates.

| View | Triangles before → after | Draw calls before → after | Scene draw before → after |
| --- | --- | --- | --- |
| Street corner | 597,872 → 523,386 | 86 → 78 | 435 → 375 ms |
| Avenue | 810,150 → 569,824 | 133 → 82 | 536 → 395 ms |
| Skyline | 711,752 → 534,272 | 88 → 65 | 320 → 255 ms |

Manhattan skips distant blocks at street level and draws farther as altitude increases. Nearby fire escapes and rooftop equipment now use a single source. All 68 stepped buildings within 240 m of the starting point passed collision checks on the roof and lower terrace. Re-run the scene checks with `FRONT_TEST=Sample node tests/play.cjs` where Playwright and Chrome are available.

### Regional Midtown

The regional map now separates distant blocks and uses one triangle per triangular tree face. At Fifth and 38th, the daylight view dropped from 3,272,722 to 1,963,024 triangles and from 1,047 to 749 ms. The evening view dropped from 3,335,656 to 2,046,918 triangles and from 1,256 to 782 ms. These figures use the same software test and compare the regional scene immediately before and after its optimization. The regional scene is still heavier than Manhattan.

![[Playtests/RegionalMidtownStreet.jpg|400]] ![[Playtests/RegionalMidtownEvening.jpg|400]]

## Rendering, towing and heists

Open **Pause** to change **Motion blur** or **Color grading**. Light blur and Film are the defaults. Reduced motion starts with blur off. The blur follows the outdoor camera, with a softer effect near the vehicle and aim point. Select Neutral to disable the color adjustment. High and Medium sample the cloud volume at ten and six depths respectively. Low uses a simpler sky.

The outdoor scene uses an approximation of atmospheric scattering. Wind moves the clouds and fine noise breaks up their edges. Three wave trains displace the water near the camera. The surface shading follows the waves, with stronger swells in rain. Nearby roads have procedural wear. Player car paint, glass and metal use physically based materials.

![[Playtests/East River.jpg|520]]
![[Playtests/Waterfront.jpg|520]]

The tow truck checks for pedestrians and vehicles during pickup and transport, including the rear swing of the load. Watch for the yielding message. Drivers can pull aside when the space is clear. A completely blocked street can still delay the tow. Press **2** away from the car to toggle its thinner, translucent blue marker.

For a quick holdup, enter a participating bank, jewelry shop or pawn shop with a firearm drawn, or press **Z** to draw it inside. Hold your aim on the cashier until they surrender. Bystanders can call the police and shorten your time inside.

For a planned heist, open **Services → Robbery → Plan** in a participating store. Choose an optional first target, compare both start times and aim at the cashier. Gold outlines show the slots your selection would use. Green shows the loot already packed. With default controls, press **T** to cycle targets, **J** to interact and **E** to find the exit or leave there. A vault needs three successful dial matches and a final packing action.

The bag pays once after you get at least 75 m away and clear both dispatch and the police search. Free Mode records the score. Life Mode pays the wallet. An indoor arrest ends the robbery and loses the bag immediately.

Chrome checks used a temporary profile. The bank test selected the vault, cycled targets, opened it and packed the reserve. The clerk report blocked an early payout, then four wanted stars appeared. The test reset the chase to verify a single payout. The jewelry test broke the case and packed the diamonds in two separate actions. A pawn shop arrest produced no second reward. Both Manhattan and regional tows reached unloading in live traffic. The regional run also needed the winch. Chrome verified all three graphics levels and saved settings. The separate obstacle tests cover a crossing car, a pedestrian and another road deck.

## Aircraft and escaping police

Walk and Drive require a landing and a stop before leaving a helicopter or plane. The last parked aircraft stays at its landing point during the session. Press 3 for directions or to board when close on foot. A roof marker includes its height above you. Use the Aircraft app for airport pickups. A new flight replaces the previous aircraft.

Taking off alone does not authorize police missile fire. At four or five stars police can return fire for 20 seconds after you fire an airborne weapon. Each pilot needs an uninterrupted lock of 3 seconds at four stars or 2.4 seconds at five. The warning shows progress and direction. Landing or breaking sight cancels acquisition.

Keep the sight on a single police target for 1.2 seconds. The amber bar fills while tracking. The red LOCK indicator pulses when ready, or stays steady with reduced motion. Shooting early launches an unguided missile. Changing targets, switching weapons, losing sight or aiming off target resets acquisition. Guided missiles can overshoot. Police pilots can dodge for 0.65 seconds with four seconds between maneuvers.

![[Playtests/Helicopter.jpg|450]]
![[Playtests/Fighter.jpg|450]]

Aircraft destruction clears police pursuit and sends the player to the nearest hospital on foot with full health. Chrome tested a helicopter shootdown, a plane shootdown and a hard helicopter landing in both modes at Manhattan Medical Center and Brooklyn General. Treatment was free in Free Mode. The Life Mode tests charged the usual hospital fees once per visit.

Break sight, leave the reported location and stay out of view until Searching expires. Spotting shows how close a single observer is to recognizing you. Duck back behind cover before it fills. Ground police within 12 m on the same level can spot you from any direction with a clear view. They need about 0.22 seconds to recognize an unchanged outfit. A more distant observer takes 0.9–1.25 seconds and aircraft take 1.45 seconds. A new witnessed crime can generate another report.

Responders head for the reported scene, then search surrounding streets. They update their description when they regain sight of you. Change clothes out of sight using Phone → Wardrobe. In a 25 m test on foot, one-star recognition took about 0.9 seconds in the reported outfit and 2.1 seconds after changing clothes. Hair alone made no difference at four stars. The five-star test took about 1.2 seconds after a clothing change. In a separate test the player left before dispatch and moved 320 m away. The first cruiser reached within 9 m of the original location.

| Wanted stars | 1 | 2 | 3 | 4 | 5 |
|---|---:|---:|---:|---:|---:|
| Life Mode search in seconds | 10 | 14 | 18 | 36 | 46 |
| Free Mode search in seconds | 14 | 18 | 22 | 36 | 46 |

## Traffic, towing and sound

Manhattan drivers check passing space and queue before blocked exits. Regional drivers account for multiple road hazards at the height of their road. The regional check stopped a car 6 m behind each of two obstacles while ignoring a tow truck 30 m higher.

A tow quote checks clearance along the pull and can shift the truck up to 18 m along the departure street. If all tested routes are blocked the phone offers no paid pickup. The simulated obstacle test needed 8 m of adjustment for a car, 10 m for a tow rig and 16 m for a bus. Map tests restored the hook or winch stage and reached West Side Motors and Flatbush Motors. These tests used vehicle settings without starting a career shift.

Touch steering ignores the first 8% of travel on each axis. Long scripted handling tests covered ten cars on wet and dry surfaces. Chrome touch emulation tested steering and reverse in both screen orientations. Outside rain, traffic and sirens fade and lose high frequencies behind glass or walls. Browser checks measured the audio levels. A listening test in heavy traffic remains open.

## Try the changes

| Action | Default |
| --- | --- |
| Crouch | Tap left Ctrl to crouch, then tap again to stand. In flight, hold it to descend. |
| Throw a grenade | Equip it in Gear and click on foot. Reload with R. |
| Leave a stopped car | 1 or E |
| Get back in beside the car | E or 2 |
| Find a parked car | Press 2 while away to toggle directions. The pin stays when you approach. Cancel or enter the car to resume the previous route. |
| Leave an aircraft | Land, stop and press 1. Pressing 2 in the air can mark your parked car without leaving the aircraft. |
| Find an aircraft | Press 3 while away. Walk up to it and press E or 3 to board. |
| Open a building | Press E by the door, then walk through. Face the lobby exit, press E and walk outside. |
| Touch weapon wheel | Hold Gear, slide onto a slot and lift. Tap Gear to shop. |
| Select a weapon while moving | Hold Q, move the mouse or scroll, then release Q |
| Buy weapons and ammunition | N → Gear |
| Honk while driving | Y with sound enabled |
| Look and aim | Move the mouse freely. Left-click fires at the reticle. Right-click centers the view. |
| Move sideways | A and D strafe on foot or steer a car. Neither turns the camera. |
| Use the HUD | Hold Alt (Option on Mac) to show the cursor. Esc pauses. |
| Switch or stow weapons | T switches weapons. Z draws or holsters. |
| Reload | R with a firearm equipped |
| Find service in Life Mode | Holster with Z and press R, or hold Alt and click the condition meter. The Garage app also lists service when driving a damaged car. |
| Repair in Free Mode | Holster and press R or click the condition meter for an instant repair. |
| Remap controls | Open Controls with / or the keyboard icon. Select a binding and press the new key or mouse button. Esc cancels. |
| Enable audio | M or the speaker icon |
| Change weather | Clear, Rain and Fog cycle during play. Select Weather in Pause to advance immediately. |
| Enable police in Free Mode | Pause, then toggle Police chase. Life Mode keeps police enabled. |

A movement key or click lets the browser capture the mouse for continuous turning. If the browser blocks capture, movement stops at the window edge. On small desktop windows, hold Alt to see the mode buttons when carrying a weapon.

## Movement and interiors

Base sprint speed is 8.25 m/s. The lower body turns toward travel and the upper body can keep aiming. Recoil moves the weapon and camera smoothly while the dot stays centered. The shot follows the center of the camera view. Reduced motion lowers the camera kick.

The open doorway displays a preview of the actual interior. The street and interior are separate scenes, with a transition at the threshold. The indoor camera follows the same character and rises near walls. Use Services for activities and Directory for rooms. The Exit shortcut remains available.

## Driving

Throttle and boost build gradually. Short steering taps make smaller corrections at speed, and releasing the key brings the wheels back toward center. Braking cuts power immediately. All ten cars keep their individual power and grip settings.

## Life Mode repairs

Choose a repair shop and set GPS. In Manhattan, shops include West Side Motors, Midtown Motor Works and Harbor Towing. Drive the damaged vehicle to the marker, stop within 12 metres of the service bay and stay in the car. Open vehicle service again to review the estimate. Approve it to pay and repair the car. Insurance and driver discounts still apply.

For a disabled car, holster and press **R**, tap the condition meter or choose Harbor Towing in Contacts. Traffic and time keep moving during the call. After connection, approve **Request tow** or hang up without paying. A changed pickup can update the quote. Service is unavailable during a pursuit or getaway. The tow quote includes a $100 callout plus $50 per kilometre of the GPS route, rounded to the nearest dollar. Selecting the quoted price pays for dispatch. Refresh in the same browser profile and map to resume your paid trip. The game saves progress at each stage, during travel and when leaving the page. It restores the car, truck and route without another charge. If the browser closes abruptly it can resume a fraction of a second earlier. Refreshing at the shop restores the unpaid estimate.

The truck checks clearance, backs up, winches an off-road car toward the street if necessary, lifts the front wheels and drives to the shop. Move the mouse to look around. Hold Space (or your remapped brake) during transport for 4× speed. On touchscreens hold the 4× button. After unloading, review and approve the separate repair estimate. Damage is saved per personal car, including flat tires and up to 48 visible impacts.

## Live weapon wheel

The wheel spaces owned guns evenly around the circle, with holster at the bottom. Gold marks the selection and mint outlines the equipped item. The wheel keeps the game running at normal speed and the camera stays steady during selection. Add guns through Gear on the phone or HUD. Guns are free in Free Mode. The bat and grenade are on-foot options in Gear. Aircraft keep Q for descent.

In Chrome the car accelerated from 0.49 to 6.49 m/s during 0.55 seconds of selection. The camera heading stayed steady. On foot the wheel selected a pistol without pausing. Tests also covered scrolling, firing suppression, holstering, live ammo during reload and locked Life Mode items. Run the existing Chrome harness with WHEEL_TEST=1 to repeat the driving test.

## Manhattan additions

- Ten new interiors bring the named venue count to 41. Try Riverside Studio or West End Coffee. Businesses have three upgrade tiers, each adding 25% of base income. Décor saves by address. Chrome checked all 41 routes, ten new interiors, a trip to floor 16 and a purchase, upgrade and collection across reload.
- Nearby buildings gain awnings, fire escapes, rooftop tanks and cooling equipment. Chrome confirmed nine detail batches unloaded after a move and no batches remained at high altitude. Water tower collisions stay active independently of the visible detail. Sustained frame rates remain unmeasured.
- Foot placement accounts for sideways travel and hip rotation. Level-ground checks stayed within 1 cm during steady strides. Slopes still need testing.
- Serious injuries start a 24-second dispatch delay. The ambulance drives the final 335 metres of the approach, or less for a nearby hospital, then follows the full return route. It stays at the hospital while nearby. The vehicle has 120 health. Hits can interrupt treatment, down the medic or leave a burned ambulance. An alarm alone cannot identify the player. One unit responds at a time. The medic and stretcher take the shortest clear path around the ambulance, personal car and nearby wrecks when one is available. Moving traffic and building walls can still intersect the path.
- M enables sound. Y honks while driving. Rain fades indoors. Chrome checked horn playback, weather gain changes, pause, mute and an older controls profile with Y already assigned.

## Shooting from a car

Hold **Q**, point at a firearm and release **Q** to equip it. Aim with the mouse and left-click to shoot. The gun follows the side you aim toward. The same magazine and reserve travel with you when you leave the car. The bat, grenade and unarmed selection cannot fire from a car. Dual pistols remain an inventory choice and use one firing point in cars. Aircraft retain their own weapons.

Chrome tests confirmed two pistol rounds spent in 0.55 seconds, 10 rounds after getting out and back in, and 12 after reloading with two rounds taken from reserve. Reloading preserved the car’s damage. In Free Mode, holstering let R repair it.

## Changes in this pass

- Pedestrians who fall after a shot stay down until pickup or distant cleanup. A lighter grazing or leg hit can cause a flinch or limp instead. Minor collisions still allow recovery. Storefront visitors now have a fall pose instead of disappearing on impact.

- Drawing, swapping, holstering and reloading now animate. Switching weapons interrupts a reload. The first-person view includes sleeves and moving weapon parts.
- Destroyed traffic and police vehicles leave solid wrecks. Old wrecks can be cleared at a distance. The car entry camera blends through the door sequence and reflections preserve the hidden driver model.
- Walking uses bent knees and separate foot placement. A spatial index limits work on distant traffic. Vehicles yield to approaching emergency units and hold at red lights.

- Police now queue incidents before dispatch. Starting delays are 0.85 seconds for direct police observation and 4.5 seconds for a civilian report. The cashier witnesses a store robbery. Officers initially search the reported location. Emergency lights alternate in short double flashes. The nearest responding cruiser controls siren volume and stereo position.
- The current personal car stays in place when exiting on foot. Re-entry restores its condition. The door and character animate, with a check for a clear side. Walking cadence, torso lean and stride length adapt to speed and turning.
- Car windows, on-foot weapons and aircraft use the aiming reticle. Firearms have different recoil and recovery. Grenades follow an arc. A sharp crossing can break missile guidance. Controls can be changed, saved and reset.
- Manhattan traffic follows connected directed streets near the player, responds to timed lights and can move around obstructions on wider one-way roads. Pedestrians cross selected corners, move away from approaching vehicles and visit storefronts.
- GPS uses one-way directions for cars and permits walking against traffic. Turn instructions can include street names. Race timers use route length where a route exists.
- The skyline has stepped towers at Fifth and 34th and Lexington and 42nd. Local shadows refresh with sunlight and travel. Rain adds streaks, road sheen and reduced grip. Fog reduces visibility.
- The garage has additional paint finishes. Vehicle type and grip affect body roll, braking and drifting. Ten cars and four work vehicles have individual engine profiles. Chrome measured their pitch and exhaust levels at 18 m/s. The electric car skips gear changes and exhaust. Indoor footsteps use actual movement through the room and outdoor wind fades inside. Generated city ambience and a siren loop are mixed with the existing effects.
- The Manhattan map searches named venues. Additional apartments, businesses, a garage, hotel and observation decks use the existing interior system. Elevators offer adjacent floors as well as lobby and top floor. Career milestones award a Life Mode bonus every five completions in the same job.

## Police, crowds and vehicle damage

Officers brake before reaching the player. In a stationary three-star driving test the closest pursuing car held 12 m back. On foot, officers can leave a stopped cruiser when they see the player within 25 m. They attempt a tackle within about 2 m. At two or three stars an unarmed player can be stunned at 2.3–9 m. At four or five stars, or from two stars with a weapon drawn, officers can fire from 3–33 m with clear sight. A stun or tackle briefly interrupts movement and firing. Remaining in contact can lead to arrest.

Press M to hear the dialogue. Officers and bystanders each have eight cues in officer.wav and civilian.wav. The unedited recordings and matching continuation files are in Voice originals. The 39b2 file is the officer and the 017d file is the bystander. Chrome verified playback, overlap prevention and pause. In a controlled group of nine witnesses, five ran and four froze. Hearing a shot alone can startle pedestrians without giving police a report.

The player has eight voiced lines for each of four events: holding a cashier at gunpoint, aiming at a pedestrian, collecting the register cash, and starting the getaway. Each set cycles through its variations before reusing them. Nearby pedestrians also have 42 text lines for daylight, nighttime, and rain while you explore on foot.

In multiplayer, nearby players hear the same voiced line the speaker chose. It fades with distance up to 55 m outdoors or 18 m inside the same interior and floor. Each listener controls playback with their own sound setting.

In solo and multiplayer, gunfire, footsteps, engines, and tire noise fade with distance. Outdoor gunshots carry up to 125 m, footsteps up to 24 m, and vehicle audio up to 65 m. Multiplayer also relays player horns. Indoor gunshots and footsteps use shorter ranges and stay in the same interior and floor.

Stereo playback places cars, footsteps, gunshots, horns, and nearby dialogue to the left or right based on the camera's facing direction. As a car passes or you turn the camera, its engine and tire sounds move across the stereo field.

Buildings and indoor partitions soften and lower positional sounds when they block the direct path. Audio returns to its clear mix as the source or listener moves past the obstruction. The same geometry checks run in solo and multiplayer.

Hudson tunnels have spaced reflections, and large interiors such as malls, stations, and bank halls have a closer reverb. Gunshots and footsteps send the strongest reflections in solo and multiplayer.

Nearby engines and emergency sirens shift up in pitch on approach and down as they recede. The Doppler shift uses motion toward or away from the listener, including the movement of other players' cars in multiplayer.

Footsteps and tire noise change with pavement, park grass, gravel paths, and shallow wet patches during rain. Multiplayer sends each player's current surface with their movement updates so nearby listeners hear the same material.

Traffic cars take separate glass, tire, body and engine damage. One moving car slowed from 9.57 m/s to a stop and pulled 1.04 m toward a punctured front tire. Re-entering the personal car preserved a parked tire hit. Traffic uses simplified forces and impact marks. Special vehicles use separate damage rules.

Bullets travel over time and lose some power at distance. Pedestrians react according to impact direction and height. The movement uses animated limbs and a timed fall. The window-fire test confirmed a first leg hit caused a limp and a second hit brought the pedestrian down. The grenade leaves the hand after 0.26 seconds, bounces and detonates 2.95 seconds after the click. Changing weapons leaves it in flight.

## Camera and performance

The chase camera now gives the sight space above the aircraft. A flight camera depth adjustment keeps the road, sidewalk and land layers distinct. The 720 m Manhattan comparison showed paving covering parts of Fifth Avenue with the old camera and a continuous road with the new one.

The following views isolate the road fix before the final camera framing adjustment.

![[Playtests/RoadsBefore.jpg|450]]
![[Playtests/RoadsAfter.jpg|450]]

The rainy 4 km replay sampled one rendered frame every ten simulated seconds after warmup. With traffic and headlights on, 19 sampled frames took a median 5.27 seconds and a maximum 6.27 seconds in headless Chrome using software graphics at 800 × 500. This includes waiting for drawing to finish. Unsampled updates took a median 0.7 ms without drawing. Neither timing predicts hardware FPS.

The indoor camera rises near a wall and keeps the avatar visible. West End Coffee after entering from first person appears below.

![[Playtests/Cafe.jpg]]

The 4 km Manhattan replay used 5,879 measured updates per run at fixed time steps. A building detail update at the 95th percentile went from 5.1 ms to 2.5 ms after dividing dense blocks into smaller batches. Across all updates the median stayed at 0.6 ms, the 95th percentile went from 1.2 to 1.3 ms and the 99th went from 2.4 to 2.0 ms. These are two CPU runs without drawing or browser paint. They do not measure displayed FPS. The street furniture lookup now searches nearby cells. The steady stair gait simulation at 120 Hz kept planted soles within 1 cm of their tread.

## Latest checks

Chrome measured a jump apex of 0.61 m. The shadow stayed 3 cm above the pavement and faded in the air. A separate aiming check showed the targeted civilian flinched with no shot, injury or reaction from a bystander. A wall and a parked car each blocked the effect. The gun needs to stay on the person for about 0.16 seconds and be visible to them.

![[Playtests/Jump.jpg|450]]

Chrome tested all 41 named Manhattan entrances, walking through West End Coffee in both directions, third-person movement, pistol, SMG, shotgun and scoped aim, the live Manhattan tow call and portrait and landscape touch emulation. The regional test previously placed the car below the Brooklyn Bridge. Starting on the deck, the call, hangup, revised fare, reload in transit and delivery to Flatbush Motors passed with one payment.

Chrome rendered the marked sedan during a pursuit. In the same Midtown test treatment began after 57.42 simulated seconds, up from 34.92. The ambulance tracked its road heading, including bends. A click from the third-person camera hit the medic. Five pistol rounds from a mix of first and third person reduced ambulance health from 120 to zero. Separate hits downed the medic and reduced ambulance health to 96. The ambulance remained visible over 155 m into departure. Simulations also checked a 600 m follow, three parked-car angles and the car locator. Run the tests from this folder with Node using tests/locator.cjs, tests/responders.cjs, tests/roadside.cjs, tests/recoil.cjs and tests/gait.cjs.

The mall camera now checks the actual floor slabs and open stairwells. Chrome stepped through ten flights in both directions across six malls with drawing suppressed. The minimum horizontal camera distance was 2.78 m. All ten regional side doors passed entry, movement and stop checks.

![[Playtests/Patrol.jpg]]

## Verification and limits

Chrome rendered Manhattan and a rainy evening scene. Browser tests verified exiting, a visible parked car, re-entry with 68% damage and flat tires, a pistol shot and reload, rebinding fire to G across reload, weather selection, delayed witness reports and advancing playback for both generated audio files. The regional startup and some interaction tests ran with drawing disabled after setup. The tests did not establish frame rates or audio mix quality.

A second Chrome pass checked mouse capture, Alt release, Gear, strafing and steering. The car turned 22.4° with a steady view after the handling update. A completed reload restored 12 rounds and an interrupted one left 11. The browser tests also covered routes to 31 venues, entry and elevator controls at 14 buildings, delayed police reports and both types of wreck. Sampled frames covered walking, running, car transitions and reloads in both views.

Run `node tests/regression.cjs` from the upgrade folder to check directed routes, walking, disconnected streets, continuous driving and stopping on a sample network.

- Test a wider range of cars, crowded intersections, sustained firing, cover, and every job. Some older help text still refers to default keys.
- Parking is for one active personal car during ordinary on-foot play. Reloading, changing vehicles, jobs or modes and fast travel can replace that state. The door animation uses an exterior panel and needs visual refinement.
- Landmark forms and heights are approximate. Most buildings remain procedural. Wet-road highlights are simulated. Traffic near the player is a local simulation with simplified turns and lane changes.
- No changes were deployed to the original site. The baseline findings in [[To Do]] refer to the original release.


## Additional tests

From this folder, run `node tests/handling.cjs` for steering and throttle checks across the fleet, `node tests/towing.cjs` for winch clearance and stage restoration, and `node tests/regression.cjs` for routes and traffic. The browser tests in `tests/play.cjs` use Chrome and playwright-core. Set SYSTEMS=1, SHOP_TEST=1 and RESUME=1 to test reloads on a saved Manhattan tow. The browser uses an isolated profile.

Set SYSTEMS=1 and STREET_TEST=1 to test vehicle hits, Ctrl movement, crowd responses, officer actions, grenade flight and damage after re-entry. Use SHOTS_TEST=1 instead for mouse fire at responders, AUDIO_TEST=1 for dialogue playback and DRIVE_TEST=1 for the 4 km update benchmark. Run DOOR_TEST=1 without SYSTEMS to capture rendered interiors. Regional stair tests use REGIONAL=1, REGION_TEST=1 and SYSTEMS=1.
