# Store robbery and lockpicking

## Walk-in stores

The city currently has two kinds of interiors. Named heist venues already have clerks, loot and police response. The smaller glass storefronts have walkable floors and decorative counters. The upgrade adds thirty-seven named stores per map across six layouts. Branches reuse each layout with different finishes and mirrored floor plans. Find them under Walk-in stores on the map or in the Heists directory.

| Walk-in store | Sales floor and doors | Loot and tradeoff |
| --- | --- | --- |
| Corner deli | Front-left checkout, two narrow aisles and a staff door behind the counter | Till by the exit. A locked office contains a cash pouch, but reaching it adds a return trip through the aisles. |
| Record shop | Checkout at the rear, low browsing bins, an unlocked listening room, locked stockroom off a side hall | Till and one bulky item on display. A boxed collectible in the stockroom competes for bag space. |
| Clothing boutique | Side checkout, open central display, an unlocked fitting room, locked office at the end of a short hall | Till and tagged premium stock. The office has a small high-value pouch, with a longer route back outside. |
| Electronics shop | Rear trade-in checkout, glass cases on either side of the entry and a locked service room off the sales floor | Cash at the till, consoles and lenses in the cases, and a premium camera kit in the service room. |
| Bookshop | Tall stacks, a reading room off the aisle and a locked rare books room | Cash at the till, signed hardbacks and a rare first edition. |
| Pharmacy | Low aisles, rear prescription counter and locked dispensary | Cash at the till, wellness displays and a sealed cash pouch. |

At a staffed register, press the checkout action to open that store's catalog. Delis sell food, record shops sell collectible releases, boutiques sell wearable clothes and accessories, and electronics shops sell collectible devices. Bookshops sell books and pharmacies sell healing supplies. Life Mode charges the normal wallet. Purchases persist in the profile and appear in **Phone → Shopping bag**.

Every eligible storefront spawns a visible clerk beside a recognizable register with a cash drawer. The register is an interaction target and shows an empty drawer after collection. Reuse the existing clerk, bag, response timer and escape payout rules. Keep the till available without equipment. Show the extra room and its door during an ordinary visit so players can plan a route. Once a robbery starts, preserve the response timer through room entry, lockpicking and cancellation.

Use physical doors with collision. An unlocked door opens with the usual interaction. A locked door identifies the room and displays either **Requires starter lockpick** or **Pick lock**. A picked door stays openable for that visit, including from the far side, so players can leave at any time. Use the existing robbery reset for door and loot resets.

## Starter mission · Spare Key

1. A phone mission sends the player to meet Vince inside Needle Drop Records. He lends the player a starter lockpick and directs them to the practice latch beside him.
2. Demonstrate Find the Click on a one-stage practice latch. The training latch makes no alert, allows free retries and can be attempted without drawing a weapon.
3. Finishing the practice lock completes the mission and permanently adds the starter lockpick to the save. Future visits can use it on eligible staff doors. Existing saves can accept the mission and previously available register jobs remain playable.

## Starter lockpick · Find the Click

Inspired by Splinter Cell: Chaos Theory. Use A/D, a stick or a touch swipe to scan an abstract dial. Its pointer twitches and clicks when it enters the hidden target. Press the configured timing action (R by default) or tap Set while the cue is active. The target stays fixed until the stage is complete, so the pressure comes from the robbery timer. A wrong confirmation costs a short retry delay and leaves completed stages intact.

- Vince’s practice latch has one wide target.
- A staff door has two stages. An ordinary secured stockroom has three.
- Keep the robbery response timer visible and running. Cancel to leave at any time. The last successful stage unlocks the door and returns movement.
- Pair each sound with a visible cue. The practice target is wider than a staff-door target.

## Advanced lockpick · Second Turn

Earn the starter lockpick and complete three successful robberies to unlock **Second Turn · Vince** in Phone → Missions. Meet Vince inside Needle Drop Records and finish the Moving Target practice latch to keep the advanced lockpick.

Use **A/D** or the arrow keys to steer, or drag on the track. Hold **R** or the touch **Turn** button while the marker is inside the moving zone. Progress holds while you reposition. The response timer runs during a robbery.

Three back rooms per map require the advanced lockpick. The electronics room holds a prototype imaging kit, the boutique office holds a limited-run designer collection, and the rare books room holds an inscribed first-edition set. The basic locks still use Find the Click and guard cash pouches, boxed pressings and other back-room haul. The Heists directory labels the advanced rooms before players set out.

## Stores with two lock tiers

| Store | Route | Staff-room reward | Advanced-room reward |
| --- | --- | --- | --- |
| Switchyard Electronics | Side entrance to the repair workshop, then cross the benches to the prototype cage | Repaired camera kit and camera console | Prototype camera crate |
| Marigold Atelier | Center staff door into the cutting room, then turn into the right-side sample archive | Deposit pouch and alarm panel | Runway sample collection |
| Folio & Finch | Staff entry at the right of the sales floor, then around the receiving stacks to the left-side vault | Rare first edition | Illustrated first-edition folio |

Walk-in shops have ceiling cameras with limited fields of view. A sustained sighting records the player and gives officers a clearer description for the getaway. Cutting CCTV shuts off the feeds and clears local footage. Cutting an alarm adds time before responders enter and leaves the footage intact.

## Security routes

Eleven branches per map have both controls. Each panel takes about two to three seconds to shut down while the robbery timer runs. Moving out of reach cancels the shutdown. Check the shop's Services menu for the panel locations.

- At Switchyard, the camera console is in the repair workshop behind the starter lock. The alarm is deeper, in the prototype cage.
- At Marigold, the fitting room holds the cameras. The alarm is behind the staff door in the cutting room.
- At Folio & Finch, the cameras are in the reading room and the alarm is inside the rare-book vault.
- Two delis swap the controls between the prep room and the locked office. Two record shops swap them between the listening room and the stockroom.
- At equipped electronics branches, the test lab holds the alarm and the service room holds the cameras. At equipped pharmacies, the alarm is off to the side of the sales floor and the cameras are behind the dispensary door.

An alarm may be worth grabbing early when its room is close. A deeper alarm can give the player time to pack the premium loot and get back outside, if they reach it before the response. The camera detour matters most when the player expects a difficult getaway.


## Guard patrols

Six high-value stores per map have a uniformed guard. The Heists directory labels these branches **Guard patrol**. Guards start walking as soon as the player visits the store, and the route continues when a robbery starts.

Switchyard’s guard crosses the repair entrance before looping toward the front. Marigold’s guard loops around the display tables and pauses near the cutting room. Folio & Finch’s guard follows the stacks and pauses near receiving. The single-lock high-security branches use shorter routes with different posts.

During a robbery, a guard needs continuous, unobstructed sight to report the player. The HUD shows the spotting progress, which falls when sight breaks. A completed radio call can bring responders in up to seven seconds sooner. Disabling the cameras leaves the guard’s sight and radio available.

A smashed display case makes an audible noise. A guard within earshot leaves their route to check it, then returns to the point they left. Walls muffle noises. The guard still sees a player who crosses their line of sight.

In a guarded shop, face a clear aisle and press **F**, or tap **Toss coin**, to throw a coin ahead of you. There are two coins per visit, and they work before or during a robbery. A guard who hears a coin checks the landing spot for about five seconds. Use that window to reach a door while their attention is elsewhere. The robbery timer and cameras keep running.

Nearby guards hear sprinting and check the last audible footstep. Sprint noise can draw them away from a coin or a smashed display. Walking is audible at very close range. Crouch-walking makes no guard-heard footsteps, even with sprint held, so you can cross behind a distracted guard while they check the sound. Breaking line of sight still matters.

## Quiet burglary

At a walk-in store, pick a staff lock with the usual interaction or choose **Services → Robbery → Sneak in**. The player holsters their weapon and can take restricted stock from back rooms. The clerk and customers stay at their posts. The cash register is part of the armed holdup route.

The response clock stays idle until a guard or camera records suspicious activity or the player touches alarmed stock with the alarm still online. Lockpicking, entering a staff area and carrying loot expose the player to sightings. Alarmed stock is marked. Camera shutdown and alarm shutdown continue to work during quiet robberies. Once a response is underway, it continues even if the player shuts down the device that detected them.

Reach the exit and press **E** to leave. An undetected solo exit pays out without a chase. A detected exit starts the usual getaway, with footage included in the report if the cameras retained it.

## Alley exits

Selected branches have a service door behind the staff entrance. The exit leads to a checked, walkable landing behind or beside the building. The Heists directory and the store’s Services menu show which exit is available.

- A free service exit opens with the usual interaction.
- A locked exit takes a two-stage Find the Click attempt. Interact again after picking it to leave.
- An alarmed exit opens quickly, but using it with the alarm online reports the player at the alley. Shut down the store’s alarm panel first to use it quietly.

Some rear doors are in the staff room and others are beyond the advanced lock. You can always turn back toward the front door if the press of time makes the rear route a bad choice.

## Playtest checks

- Enter each added shop normally and verify the clerk, checkout and doors are visible. Walk each public route and confirm the furniture and doors leave enough clearance.
- Verify a register-only robbery before the starter mission, a stocked-room robbery afterward, and that the same till or loot display pays out only once per robbery.
- Try a locked door with no tool, win the tutorial and reload the save. Check keyboard remapping, touch, wrong confirmations, stage progression, cancel, and the response timer expiring during the minigame.
- Compare a quick till run with a back-room run. The extra loot should justify staying longer when the route is clear, and leaving it should be a viable choice when response is close.
