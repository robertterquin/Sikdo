# Bantay Game Design and Development Plan

**Approval draft · 3 December 2026**

**Bantay** is a Filipino-inspired, side-view 2D fighting game. The first playable build pits the courier **Lira** against the harbor guardian **Dangal** at **The Old Harbor**. A perfect parry earns an Echo charge. Spending it replays the fighter’s latest strike from the place it began. Players learn to read their opponent’s reach, bait a commitment, and decide where to leave an Echo.

The initial build should answer one question. **Do players change where they stand and when they attack because an Echo could return to that spot?** The proposed timings, controls, damage values, and game modes below give that question a concrete test. Treat the numbers as starting points for tuning.

## First playable build

| Area | First playable build | Subsequent work |
|---|---|---|
| Roster | Lira and Dangal, both selectable by the player | Additional fighters once the starting matchup feels distinct from both sides |
| Arena | The Old Harbor, a single horizontal duel space | Market Roofs and Salt Flats after the harbor proves the camera and combat rules |
| Modes | Quick Match against the CPU and a compact Practice mode | Local versus, then a solo ladder as the roster grows |
| Platform | Desktop browser with keyboard controls | Controller support is a follow-up to the first keyboard playtest. Touch controls require their own layout and playtest. |
| Presentation | Komiks-inspired combat sprites, a face-off screen, a concise HUD, parry and Echo feedback | More elaborate intros and a signature finish animation once the core animation set is stable |
| Distribution | A shareable browser playtest build | Public release planning after playtest feedback |

The two-fighter roster is confirmed. The remaining first-build scope follows our discussion and is ready for approval. Quick Match is the first complete loop. Practice makes it possible to test the hardest skill on demand.

## World and visual direction

On the night a fictional Philippine port closes its gates, Lira arrives carrying a dispatch that needs to leave before dawn. Dangal has orders to keep the waterfront closed. Their face-off can establish that conflict in one short exchange. The fight carries the rest of the scene.

- **Art style.** Use flat ink colors, thick outer contours, and two or three shadow tones. Give Lira a short indigo jacket, a loose sash, and a low stance. Give Dangal a broad rust-colored coat, a wooden mask, and an upright staff silhouette. Approve their front, side, and three-quarter drawings before refining portraits or sprites.
- **Place.** Draw a reference sheet for a single Philippine waterfront before final arena art. Study the relationship between the quay, buildings, boats, and people. Use capiz-inspired window grids and outrigger hulls where they fit the scene. Record source and license information for assets used in the game.
- **Readability.** Use softer values for the water and distant buildings. Keep foreground props out of the fighting lane. Give Lira’s baton and Dangal’s staff clear silhouettes in windup, active, and recovery poses. Preserve readable outlines over the brightest and darkest parts of the stage.
- **Combat cues.** A short gold spark and sharp sound identify a perfect parry. A violet silhouette, ground ring, and distinct windup identify the Echo. Use a filled versus outlined diamond as well as color to show charge status. Put longer descriptions in Practice.
- **Motion and sound.** Give each fighter a distinct footfall and weapon sound. Keep harbor ambience low enough for players to hear attacks. Include separate controls for effects and ambience, plus a reduced-effects option that keeps gameplay cues visible.

The current visual references show the harbor duel, Echo storyboard, and pre-fight face-off. The stage and HUD may need more breathing room once the fighters are animated. The arena uses the mockups’ warm, rainy dusk palette.

### Filipino setting study

Use a Filipino setting as a design requirement. **Lumang Pantalan** is the proposed Filipino name for The Old Harbor. The revised arena treats it as a working river port, with cargo sheds, rice and sugar sacks, and low boats sharing the waterfront. Use the historical Port of Iloilo as one reference for Bantay’s fictional port. The National Museum’s Habol Panay collection gives the costume team a regional starting point for woven materials. [NHCP Port of Iloilo registry](https://philhistoricsites.nhcp.gov.ph/registry_database/port-of-iloilo/) and [National Museum Habol Panay Gallery](https://www.nationalmuseum.gov.ph/exhibitions/nm-western-visayas-regional-museum/habol-panay-gallery/)

The revised face-off tries short Filipino dialogue, **Laban** for the duel action, and an unmasked Dangal dressed as a working harbor guard. The arena mockup tries **Alingawngaw** for Echo Counter. Treat the regional reference, character costume changes, and language options as proposals for the next art approval.

## Match flow and controls

**Quick Match** opens fighter selection. The CPU takes the other fighter. The face-off names the fighters and arena, then **Begin Duel** starts a short countdown. The match ends when a fighter wins two rounds. The result screen offers **Rematch**, **Change Fighter**, and **Main Menu**. Rematch restarts the same matchup, including health, charges, and the score.

Each round starts at full health with 60 seconds on the clock. A knockout wins the round. At time-out, the fighter with more health wins. A double knockout or equal health at time-out draws the round and leaves the round score as it was. A new round clears Echoes, attack history, input buffers, and temporary combat state. Pausing stops the round clock and simulation together. Switching away from the window pauses the match and clears held keys. Resume is explicit.

| Keyboard input | Action |
|---|---|
| `A` / `D` | Walk left or right. Try a short double-tap dash during tuning. |
| `W` / `S` | Jump or crouch |
| `J` | Light attack |
| `S` + `J` | Low attack |
| `K` | Heavy attack |
| Toward + `K` | Signature attack |
| Away + `K` | Retreating attack |
| `L` | Guard. The opening frames of a fresh guard press can parry. |
| `S` + `L` | Crouching guard |
| `Space` | Spend a charge to activate Echo Counter |
| `Esc` | Pause or return from a menu |

Toward and away are relative to the opponent at the moment the command is accepted. For example, a fighter on the left uses `D` + `K` for their signature move and `A` + `K` after switching sides. The control guide shows both examples. Holding a key keeps eligible movement or guard active. Attacks, parry attempts, and Echo activation each require a new press. Reserve the game keys while a match has focus so Space and the movement keys behave predictably. Support keyboard navigation and remapping before the wider test, and surface conflicts in the binding screen.

## Combat rules

### Movement and defense

Fighters walk, crouch, jump, and turn to face each other when free to act. They occupy physical space on the ground, so walking into a rival cannot swap sides. Jumping over a rival can swap sides when there is sufficient clearance. The first build uses jumping as a spacing option. Attacks and guarding are grounded. A committed strike keeps its original facing for its full animation, even if the opponent crosses over.

Standing guard blocks mid attacks and overheads. Crouching guard blocks mids and lows. A fresh guard press opens a proposed four-step parry window. The guard stance still determines which strikes qualify. A parry prevents damage, releases the defender from block stun, and sends a live attacker straight into recovery with six extra steps. This creates a brief chance to counter if the defender is in range. A correctly guarded hit outside the window becomes a normal block. Normal blocks prevent health damage and briefly restrict movement.

Holding guard continues to block after the parry window expires. Starting a guard press begins a short lockout before another eligible press can open a parry window. Releasing and pressing again during the lockout can guard normally. This makes repeated taps a poor substitute for timing. Start with a 20-step lockout and adjust after players try it.

### Attack timing and damage

Each attack has a **windup**, an **active window**, and a **recovery**. The windup gives the defender a cue. During the active window an attack can connect once. During recovery, a miss can be punished. Getting hit cancels an attack that has yet to connect. If both attacks are already active and connect on the same simulation step, resolve a trade.

Each fighter starts with 100 health. Use the following data in the first tuning pass. Timing is in steps at a proposed simulation rate of 60 steps per second. The range descriptions set the matchup goals. Establish exact hitbox sizes in the graybox build using the fighters’ actual poses.

| Fighter and move | Input | Guard type | Windup / active / recovery | Damage | Intended use |
|---|---|---|---|---|---|
| Lira · Quick Tap | Light | Mid | 6 / 2 / 9 | 7 | Fast close-range check and combo opener |
| Lira · Low Sweep | Down + Light | Low | 11 / 3 / 15 | 9 | Catch standing guard at close range |
| Lira · Crosscut | Heavy | Mid | 13 / 3 / 18 | 14 | Close-range punish after a miss |
| Lira · Courier’s Rush | Toward + Heavy | Mid | 16 / 3 / 22 | 16 | Advance from mid-range and risk a punish if blocked |
| Lira · Slipstrike | Away + Heavy | Mid | 17 / 3 / 19 | 12 | Step out and answer a short attack |
| Dangal · Staff Check | Light | Mid | 8 / 3 / 11 | 7 | Interrupt an advance at the tip of the staff |
| Dangal · Dock Sweep | Down + Light | Low | 15 / 3 / 20 | 11 | Threaten standing guard from farther out |
| Dangal · Harbor Drop | Heavy | Overhead | 22 / 3 / 24 | 18 | Punish crouch guard with a clear windup |
| Dangal · Gatekeeper | Toward + Heavy | Mid | 17 / 4 / 25 | 17 | Claim mid-range and risk a long recovery on a miss |
| Dangal · Return Swing | Away + Heavy | Mid | 19 / 3 / 22 | 15 | Catch a player chasing a retreat |

Give each fighter one deliberately authored two-hit combo. Lira can cancel a landed **Quick Tap** into **Crosscut** at close range. Dangal can cancel a landed **Staff Check** into **Gatekeeper** when in reach, with most of his advantage coming from the first poke. The second attack should fit inside the first attack’s hit stun when timed correctly. Set combo timing, hit stun, and pushback together. The cancel is available on a clean personal hit. Regular blocks and misses leave the first move’s normal recovery in place. Lira’s first pass relies on movement and lows to pressure defense. Playtesting should reveal whether she needs an overhead later.

### Echo Counter

1. **Earn.** A perfect parry on an opponent’s personal strike fills one charge. The charge stays available for the round. Further qualifying parries can defend as usual while the charge is full.
2. **Record.** A fighter’s latest committed personal strike becomes the Echo candidate when the attack starts, including an attack that later misses or gets interrupted. Record the move, its starting position, and its facing. The charge can be earned before or after recording the strike.
3. **Spend.** Press Echo while grounded and free to act. If a charge and recorded strike are ready, consume the charge and display the replay at the stored position. An invalid press leaves the charge available. The fighter stays under the player’s control while the Echo attacks. Each fighter can have one active Echo at a time.
4. **Replay.** Show the violet cue for a proposed eight steps before the replayed windup. Then play that strike’s authored motion and hitboxes in its original direction. Stage edges clamp scripted displacement. The Echo has no body collision, deals a proposed 55% of the original strike’s damage rounded to a whole number, and can connect once. It shares the original strike’s guard type. It cannot record a new candidate or trigger a combo cancel.
5. **Defend.** Block at the correct height, parry at the correct height, or move out of reach. Parrying an Echo prevents its damage and uses the normal parry cue. Charge comes from parrying a live fighter. Guard responds to attack height regardless of which side the Echo appears on.

**Simultaneous pressure.** If a live strike and its owner’s Echo would hit the same defender on the same simulation step, resolve the live strike and consume that Echo contact. A defender can switch guard height during guard stun. During playtesting, check whether staggered Echo and live attacks still create unavoidable low and overhead sequences. Increase the Echo cue or adjust stun and follow-up timing if players cannot respond after seeing the setup.

**Acceptance example.** Lira throws Low Sweep at mid-stage and backs away. She has an Echo charge. Dangal advances. Lira presses Echo while still at the new position, and the replay appears at the sweep’s original spot, facing the original direction. Dangal can crouch-block, time a crouching parry, or stop short. The HUD charge turns off at activation. If he parries the replay, his own charge stays as it was.

## Arenas

| Arena | Setting and layout | Build order |
|---|---|---|
| The Old Harbor | Level stone quay, capiz-lit waterfront buildings and moored outriggers. Fixed fighting lane and camera, with left and right limits visible in the scene. | First playable build |
| Market Roofs | A sunny roof terrace near the market, with awnings beyond the fighting lane. Use the harbor’s starting geometry for the first art study. | Second arena candidate |
| Salt Flats | Open salt beds with reflecting water and distant lamps. Keep the playable strip visibly dry or firm so the walkable area is clear. | Later arena or solo-ladder finale |

For the harbor, establish the floor line, walkable limits, round-start positions, and camera frame in graybox before final art. Start both fighters outside the range of either immediate strike. Leave room on either side of the starting positions to reset the fight, with shorter retreat space as a fighter approaches an edge. Use the same stage bounds for both fighters and keep the ground plane level. Keep events such as rain and boats in the scenery. Freeze the usable width after both fighters can play their preferred range and retreating into a corner feels consequential.

**Arena acceptance.** At center stage and near both ends, a player can read all of Dangal’s staff windups, see Lira’s low swing, and locate the Echo by the time its windup begins. Check the result at the smallest supported viewport and with reduced effects. Graybox footage and the approved art frame should use the same camera and fighter scale.

## Practice mode and CPU opponent

Practice defaults to the selected fighter in the harbor and offers four opponent behaviors. **Stand** lets players learn range. **Guard** lets them test high and low attacks. **Repeat attack** repeats a selected move with a pause, so players can practice one timing. **Reset** returns both fighters to their starting positions and clears input, damage, and Echo state. Add an **Echo charge** toggle so players can practice placement repeatedly. A short drill prompts the player to parry once, throw a strike, move away, and replay it. The drill checks each input in sequence and shows where the replay will begin.

The Quick Match CPU uses the same movement, charge, guard, range, and timing rules as the player. Base its choices on distance and on attack cues after a tunable reaction delay. Give it bouts of walking, poking, and opening opportunities for the player. Lira’s CPU closes distance and sometimes retreats after a strike. Dangal’s CPU tries to hold staff range and sometimes commits to a long recovery. Start with one approachable difficulty that leaves visible openings. Use scripted practice behaviors to verify combat rules independently of CPU decisions.

## Development approach

The proposed first stack is **TypeScript and Canvas 2D** for the arena, with ordinary HTML for menus and settings. Confirm that choice before implementation and use a short technical spike if an existing engine is under consideration. The combat rules can remain the same either way.

- **Simulation.** Advance the match in fixed 60 Hz steps. Read buffered input, update fighter states and movement, evaluate collision and strike contacts, resolve results, then emit visual and audio events. Use a render loop to display the simulation. Keep stage bounds and fighter positions in world units so resizing the canvas cannot change the matchup.
- **Fighter data.** Store moves as data with timing windows, movement offsets, hitboxes, guard type, damage, stun, and pushback. Reuse those definitions for Lira and Dangal’s real strikes, Echoes, and training behaviors. Keep visual asset placement editable without changing combat timings.
- **Debug views.** Add a local developer toggle for hitboxes, fighter state, Echo origin and direction, and current move step. Make Practice reset to a reproducible state. Capture input sequences for repeatable tests of parries and simultaneous hits.
- **Browser behavior.** Start with a 16:9 desktop viewport and test at 1280×720 and the proposed minimum of 960×540. Fit the playfield proportionally. Provide clear keyboard focus in menus. Verify key release, focus loss, and resizing before art integration. Test with laptop speakers and with audio muted.
- **Art pipeline.** Approve key poses for idle, walk, jump, crouch, guard, parry, hit, and knockout, plus the windup, contact, and recovery for each move. Build at least one complete Lira–Dangal exchange before finishing the full sprite set. Export portraits, layered arena art, effects, and sprite animations as separate assets. Use the same base motion for live and Echo attacks so players recognize the replay.

## Milestones and acceptance

| Milestone | Work to finish | Exit condition |
|---|---|---|
| 0. Approve the plan | Agree on scope, Echo rules, and visual approach. Set open choices below. | Both fighters, the harbor, and the first playtest goal are clear enough to implement. |
| 1. Graybox combat | Input, movement, camera, boundaries, hit detection, blocking, a strike per fighter, and round reset. | A round can be played with both orientations and reliably reset. Windup, contact, and recovery match the move data. |
| 2. Prove the duel | Add ten moves, two short combos, parry, Echo recording and replay, and a repeat-attack Practice script. | The acceptance example works. Center, corner, side-switch, and overlapping-contact cases pass. Players use both fighters to try Echo setups. |
| 3. Complete the game loop | Fighter selection, CPU behavior, pause, results, rematch, and Practice controls. | A new player reaches a duel from the menu, finishes a match, rematches, and completes the short Practice drill without assistance. |
| 4. Integrate presentation | Fighter animation, harbor layers, face-off, combat HUD, audio, and reduced effects. | Moves and Echoes remain readable at both target viewport sizes. Combat audio and visuals remain synchronized with simulation events. |
| 5. Share the playtest build | Browser checks, feedback prompt, fixes for match blockers, and a shareable link. | Both fighters, both modes, and a full match pass the release checks. The team can describe what people learned about Echo and what needs retuning. |

Combat and screen structure can advance using placeholders once the plan is approved. Final arena paint depends on locking the fighting floor and camera. Final attack effects depend on the timing and anchor points of the sprites. Sound can start with a small temporary set so parry timing is audible during early tests.

## Verification and playtest

| Check | What constitutes a pass |
|---|---|
| Input and side switching | Toward and away commands resolve correctly facing either direction. Attack and Echo do not repeat on held keys. Pausing and changing focus do not leave keys held or the clock running. |
| Rules at move boundaries | The first and last active steps register correctly. Proper standing and crouching guards work. Parry works inside its window and returns to ordinary guard outside it. Equal-time personal hits can trade. |
| Echo lifecycle | A charge is earned and spent correctly. A whiff becomes a record. Activation without a valid record retains the charge. An Echo can start after a side switch, respects arena edges, preserves the stored facing, and disappears on reset. |
| Match and mode flow | Knockout, time-out, draw, round transition, match result, rematch, and Practice reset complete for either fighter. The CPU can use its own Echo and obeys the same rules. |
| Screen and audio | Health, timer, round score, and charge are visible. Players can distinguish Echo cues with sound off and in reduced-effects mode. Layout stays usable at the minimum viewport. |
| Browser playtest | Complete a match and run Practice in current desktop Chrome, Firefox, and Safari before sharing widely. Capture the browser, viewport, and reproduction steps for issues. |

Run an early test with five people if available. Watch them play one round before explaining Echo, then let them try the Practice drill and play again. Ask them to show where the next Echo will appear and demonstrate one way to defend against it. A proposed early pass is four of five people explaining the replay position after practice and at least three deliberately changing their spacing to use or avoid an Echo in the replay round. Treat those results as tuning feedback from a small sample. Also record accidental dashes, common guard errors, and any attack testers consistently fail to read.

## Risks and decisions before development

| Risk | Response |
|---|---|
| Echo looks like another live fighter | Use a distinct silhouette, ground ring, windup cue, and charge indicator. Playtest readability with sound muted. |
| Echo creates forced hits or dominates every exchange | Start with reduced damage, one charge, and a readable windup. Use recorded problem sequences to adjust timing and stun. |
| One fighter controls every useful distance | Test both fighters at close range, staff range, and at the edge. Tune hitboxes, forward movement, and recovery together. |
| Parry or double-tap dash triggers by accident | Track inputs during early tests. A guard press stays predictable. Keep double-tap dash only if players can still take two deliberate small steps. |
| Art production outpaces combat tuning | Approve one exchange and one stage frame first. Produce the rest of the sprite set after the required poses and timing are clear. |

**Approve before implementation:** two playable fighters, one harbor arena, desktop keyboard for the first playtest, Quick Match against the CPU, and Practice. Approve the Echo’s recorded position and facing, its one-charge limit, and its use of the original guard type. The provisional dash input, frame values, damage, arena width, and CPU reaction delay belong to playtesting. The title, character names, and arena names are working names until the presentation is approved.

## Roster expansion plan (5 → 10 fighters)

All additional fighters stay grounded in Sikdo’s interconnected Philippine river-port and town world, matching the existing cast’s visual grammar: practical weathered working clothes (rolled-sleeve wrap tunics, dark charcoal cropped trousers, woven *hablon* sashes or aprons, leather sandals), muted earthy komiks pigments, realistic human proportions, and everyday trade tools as weapons.

### Current playable roster (5)

| Fighter | Trade | Home arena | Weapon | Core playstyle |
|---|---|---|---|---|
| **Lira** | Port courier | Lumang Pantalan | Arnis baton | Fast close-range rushdown + wind projectile |
| **Dangal** | Harbor guard | Lumang Pantalan | Watchman bamboo staff | Long-reach spacing & defensive anchor |
| **Sela** | Boatwright | Pamilihan sa Gabi | Caulking wooden mallet | Agile mid-range footwork & forward pressure |
| **Simo** | Dock porter | Bakuran ng Gilingan | Wrapped fists | Heavyweight close-range grappler (`Karga` throw) |
| **Ines** | Procession drummer | Plasa ng Bayan | Fiesta drum & mallets | Delayed-timing rhythm mixups & overhead control |

### Approved next five fighters (for art production & implementation)

| Fighter | Trade | Home arena | Weapon | Palette & costume notes | Archetype & signature ability (`I`) |
|---|---|---|---|---|---|
| **Belen** | Sugar-mill blacksmith (*Panday*) | Bakuran ng Gilingan | Short forging hammer & iron tongs | Charcoal linen rolled-sleeve tunic, heavy scorched leather apron, burnt-copper sash | Heavy counter-hitter — **Pukpok sa Palihan** (high-impact downward guard-crusher) |
| **Kiko** | River ferryman (*Bankero*) | Lumang Pantalan | Wooden *bangka* paddle & coiled net | Muted sea-pine wrap shirt, sun-weathered waist tie, optional rolled cuff trousers | Mid-range pull & sweep zoner — **Hila ng Lambat** (weighted net snare that tugs rivals in) |
| **Mina** | Night-market weaver (*Manghahabi*) | Pamilihan sa Gabi | Twin smooth wooden shuttle-sticks | Muted moss-olive wrap blouse, long woven *hablon* loom sash, braided bun with wooden pin | Parry & counter-stance specialist — **Balik-Sikdo** (cross-stick counter stance) |
| **Aris** | Town night watchman (*Sereno*) | Plasa ng Bayan | Brass-capped nightstick & lantern hook | Bone-cream *camisa de chino*, muted wine-brown vest, braided leather belt | Precision whiff-punisher — **Ronda** (long lunging hook-strike that catches startups) |
| **Tala** | Highland rice-terrace runner (*Tagapag-ani*) | Hagdan ng Palayan | Curved wooden harvesting pole | Muted clay-gold & slate-green rain-cape wrap, bound calves, light agile stance | Aerial & mobility specialist — **Bugso ng Hangin** (diagonal air-vault leaving an airborne Echo) |

**Art production reference:** Generate each fighter’s `*-showcase.webp` and 12-pose `*-komiks.webp` sprite sheet using `lira-showcase.webp` and `dangal-showcase.webp` as direct style references so line weight, shading, skin warmth, and weathered fabric textures match seamlessly across all 10 fighters.
