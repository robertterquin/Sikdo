import type { CombatName } from '../expansion/combatants'
import { expansion, type HomeId } from '../expansion/catalog'
import type { FighterName } from './moves'
import { homeStageFor, stageNames, type StageId } from './stages'

export type EpiloguePanel = {
  heading: string
  caption: string
  quote?: string
}

export type FighterEpilogue<N extends CombatName = FighterName, S extends StageId | HomeId = StageId> = {
  fighter: N
  issueNumber: string
  title: string
  subtitle: string
  homeStage: S
  panels: readonly [EpiloguePanel, EpiloguePanel, EpiloguePanel]
}

export const fighterEpilogues: Record<FighterName, FighterEpilogue> & Record<keyof typeof expansion, FighterEpilogue<keyof typeof expansion, HomeId>> = {
  Pio: {
    fighter: 'Pio', issueNumber: '16', title: 'Huling Sipa', subtitle: 'One Last Kick', homeStage: expansion.Pio.stage,
    panels: [
      { heading: 'I · The Catch', caption: 'The little washer lands in Pio’s palm. Three red threads are all that remain of its tail.' },
      { heading: 'II · Back at Recess', caption: 'Under the acacia, a girl has been trying to keep a bottle cap in the air. Pio kneels to tie a fresh tail.' },
      { heading: 'III · A New Record', caption: 'The bell rings at twenty-seven. Pio is still counting when the teacher steps outside.', quote: '“Isa pa, Ma’am. Malapit na niyang malampasan ang rekord ko.”' },
    ],
  },
  Maya: {
    fighter: 'Maya', issueNumber: '17', title: 'Sa Likod ng Tabing', subtitle: 'Behind the Curtain', homeStage: expansion.Maya.stage,
    panels: [
      { heading: 'I · A Broken Rib', caption: 'As the cheers die away, Maya finds a splinter of bamboo poking through her fan.' },
      { heading: 'II · The Seamstress', caption: 'Her mother stitches the silk by lamplight, humming a duet they used to sing backstage.' },
      { heading: 'III · Two Voices', caption: 'The curtain rises on two chairs. For the first time in years, both women face the audience.', quote: '“Nanay, sa inyo ang unang linya.”' },
    ],
  },
  Badong: {
    fighter: 'Badong', issueNumber: '18', title: 'Ang Unang Tapayan', subtitle: 'The First Jar', homeStage: expansion.Badong.stage,
    panels: [
      { heading: 'I · The Prize', caption: 'Badong trades his winnings for a cartload of clay and brings it home before dusk.' },
      { heading: 'II · Uneven Hands', caption: 'His apprentice has made a crooked jar. Badong stops the boy just before he can crush it.' },
      { heading: 'III · Side by Side', caption: 'From the highest shelf Badong brings down a smaller jar, leaning just as far to the left.', quote: '“Akin ang isang iyan. Sabay nating ilagay sa harap.”' },
    ],
  },
  Nena: {
    fighter: 'Nena', issueNumber: '19', title: 'Araw ng Pahinga', subtitle: 'A Day Off', homeStage: expansion.Nena.stage,
    panels: [
      { heading: 'I · A Quiet Bank', caption: 'Nena returns to the spring with aching hands. All the baskets are empty.' },
      { heading: 'II · In the Sun', caption: 'Every sheet in the village hangs between the trees. Behind the last one, someone starts to laugh.' },
      { heading: 'III · The Picnic', caption: 'Her friends have saved her the coolest stone and the crispiest bit of rice from the pot.', quote: '“Bukas na ang labada. Pahingi pa ng tutong!”' },
    ],
  },
  Isko: {
    fighter: 'Isko', issueNumber: '20', title: 'Huling Biyahe', subtitle: 'The Last Train', homeStage: expansion.Isko.stage,
    panels: [
      { heading: 'I · The Signal', caption: 'Isko reaches the platform as the last train slows. His old lantern is still burning.' },
      { heading: 'II · A Familiar Face', caption: 'A small hand wipes a circle in the fogged glass. His daughter has stayed awake all the way from Manila.' },
      { heading: 'III · Off Duty', caption: 'The new brakeman takes the lantern. Isko takes the smaller hand and walks home in the rain.', quote: '“Tara na, anak. Ikaw naman ang magkukuwento.”' },
    ],
  },
  Lira: {
    fighter: 'Lira',
    issueNumber: '01',
    title: 'Liham sa Bukang-Liwayway',
    subtitle: 'A Letter at Dawn',
    homeStage: homeStageFor('Lira'),
    panels: [
      {
        heading: 'I · Beyond the Pier',
        caption: 'Rain fades over the lanterns as Lira tucks her worn rattan stick beneath her sash, the final rival bowing in respect.',
      },
      {
        heading: 'II · The Unbroken Route',
        caption: 'Before sunrise touches the bay, the sealed dispatch reaches the island council—not a single wax seal smudged by the storm.',
      },
      {
        heading: 'III · Ahead of the Wind',
        caption: 'Already another pouch waits at the dock. Lira grins, leaps the pier wall, and vanishes into the morning mist.',
        quote: '“Walang bagyong makakapigil sa balitang kailangang makarating.”',
      },
    ],
  },
  Dangal: {
    fighter: 'Dangal',
    issueNumber: '02',
    title: 'Haligi ng Pantalan',
    subtitle: 'Pillar of the Old Pier',
    homeStage: homeStageFor('Dangal'),
    panels: [
      {
        heading: 'I · Quiet After the Squall',
        caption: 'Dangal held his footing through the entire gauntlet. Even the fiercest challengers broke against his guard.',
      },
      {
        heading: 'II · The Lantern Watch',
        caption: `By dusk he returns to ${stageNames.harbor}, setting his ironwood baston beside the mooring posts as fishing boats glide safely home.`,
      },
      {
        heading: 'III · A Steadfast Oath',
        caption: 'Young dockhands gather to learn the patience of his stance—knowing the harbor sleeps safely beneath his shadow.',
        quote: '“Hangga’t nakatayo ako sa daungan, ligtas ang bawat uuwi.”',
      },
    ],
  },
  Sela: {
    fighter: 'Sela',
    issueNumber: '03',
    title: 'Bagong Layag sa Dalampasigan',
    subtitle: 'New Sails on the Shore',
    homeStage: homeStageFor('Sela'),
    panels: [
      {
        heading: 'I · Grain and Resolve',
        caption: 'Sawdust still clings to Sela’s sleeves as the crowd cheers—her heavy mallet turning every frantic rush into splintered momentum.',
      },
      {
        heading: 'II · The Boatyard’s Pride',
        caption: 'Back at the shoreline shed, she carves the final prow of a swift outrigger bangka, fitting every rib with the calm precision of a master.',
      },
      {
        heading: 'III · Built for Rough Seas',
        caption: 'At high tide the new vessel slips into the waves, carrying her mark across every island cove.',
        quote: '“Ang tibay ng bangka ay nasusukat sa gitna ng malalakas na alon.”',
      },
    ],
  },
  Simo: {
    fighter: 'Simo',
    issueNumber: '04',
    title: 'Bigat ng Balikat',
    subtitle: 'Weight of the Shoulders',
    homeStage: homeStageFor('Simo'),
    panels: [
      {
        heading: 'I · Unmoved by the Storm',
        caption: 'Across the gauntlet, faster blades and flashier footwork fell short the moment Simo closed the gap and planted his heels.',
      },
      {
        heading: 'II · Dawn at the Mill',
        caption: 'He declines the winner’s purse for a sack of milled rice instead, hoisting it onto his shoulder for the families along the courtyard.',
      },
      {
        heading: 'III · Honest Strength',
        caption: 'Neighbors laugh as the toughest grappler in the archipelago sweeps the mill steps before the first cart rolls in.',
        quote: '“Hindi pang-yabang ang lakas—pang-alalay ito sa kapwa.”',
      },
    ],
  },
  Ines: {
    fighter: 'Ines',
    issueNumber: '05',
    title: 'Huling Kumpas ng Pista',
    subtitle: 'The Fiesta’s Final Cadence',
    homeStage: homeStageFor('Ines'),
    panels: [
      {
        heading: 'I · Rhythm Unbroken',
        caption: `Buntings sway above ${stageNames.plaza} as Ines spins her twin sticks—every parry and counter landing right on the downbeat.`,
      },
      {
        heading: 'II · The Town’s Heartbeat',
        caption: 'That evening, lantern parades wind through the square with Ines at the front, her drumroll echoing off the old stone belltower.',
      },
      {
        heading: 'III · Music in Every Step',
        caption: 'Children tap wooden sticks along the curbs, learning that discipline and joy beat to the very same pulse.',
        quote: '“Kapag sabay ang tibok ng bayan, walang makakatalo sa ating ritmo.”',
      },
    ],
  },
  Belen: {
    fighter: 'Belen',
    issueNumber: '06',
    title: 'Baga ng Palihan',
    subtitle: 'Embers of the Forge',
    homeStage: homeStageFor('Belen'),
    panels: [
      {
        heading: 'I · Tempered in Battle',
        caption: 'Sparks seemed to follow every swing of Belen’s hammer, shattering rigid guards and turning pressure into molten openings.',
      },
      {
        heading: 'II · Back to the Anvil',
        caption: 'With the tournament won, she rekindles her courtyard forge—repairing plowshares and bolos for farmers from sunrise to dusk.',
      },
      {
        heading: 'III · Steel That Endures',
        caption: 'Steam hisses from the quenching trough as Belen lifts a fresh blade, smiling at the reflection of the glowing coals.',
        quote: '“Sa init ng apoy at bigat ng martilyo nabubuo ang tunay na tibay.”',
      },
    ],
  },
  Kiko: {
    fighter: 'Kiko',
    issueNumber: '07',
    title: 'Huli sa Ilalim ng Buwan',
    subtitle: 'Catch Beneath the Moon',
    homeStage: homeStageFor('Kiko'),
    panels: [
      {
        heading: 'I · Turning the Tide',
        caption: 'Rivals rushed headlong into Kiko’s net only to find themselves pulled off balance like driftwood caught in a riptide.',
      },
      {
        heading: 'II · Lanterns of the Night Market',
        caption: `Before midnight, Kiko hauls gleaming baskets of silver fish into ${stageNames.market}, sharing stories and warm broth with the stallkeepers.`,
      },
      {
        heading: 'III · Friend of the Current',
        caption: 'He slings his paddle over one shoulder and nods toward the dark water—ready whenever the tide calls again.',
        quote: '“Huwag kalabanin ang agos—basahin mo ito at ikaw ang mangunguna.”',
      },
    ],
  },
  Mina: {
    fighter: 'Mina',
    issueNumber: '08',
    title: 'Sinulid ng Kapalaran',
    subtitle: 'Threads of Destiny',
    homeStage: homeStageFor('Mina'),
    panels: [
      {
        heading: 'I · Reading the Weave',
        caption: 'To onlookers it felt uncanny—Mina stepped inside every strike a heartbeat early, answering chaos with effortless symmetry.',
      },
      {
        heading: 'II · Colors of the Courtyard',
        caption: `Back at ${stageNames.weavery}, she sets a new pattern on her loom—fifteen bright threads intertwined in tribute to the fighters of the gauntlet.`,
      },
      {
        heading: 'III · Pattern Without End',
        caption: 'As filtered daylight spills across the courtyard, the finished cloth flutters in the breeze—a silent chronicle of the tournament.',
        quote: '“Bawat laban ay hibla—kapag pinagsama, mas nagiging matibay ang habi.”',
      },
    ],
  },
  Aris: {
    fighter: 'Aris',
    issueNumber: '09',
    title: 'Ilaw sa Hatinggabi',
    subtitle: 'Lantern at Midnight',
    homeStage: homeStageFor('Aris'),
    panels: [
      {
        heading: 'I · Order Restored',
        caption: 'Not a single ambush caught Aris off guard. His lantern beam cut through every feint until the final challenger stood down.',
      },
      {
        heading: 'II · The Quiet Patrol',
        caption: `With the trophy left inside the watchhouse at ${stageNames.watchtower}, Aris walks the stone walls, checking shutters and tending lanterns.`,
      },
      {
        heading: 'III · Until First Light',
        caption: 'He raises his brass lamp against the rain—steady, watchful, and always first to answer a cry in the dark.',
        quote: '“Habang may liwanag sa aking parol, walang maiiwan sa dilim.”',
      },
    ],
  },
  Tala: {
    fighter: 'Tala',
    issueNumber: '10',
    title: 'Lipad sa Ulap',
    subtitle: 'Flight Above the Clouds',
    homeStage: homeStageFor('Tala'),
    panels: [
      {
        heading: 'I · Above the Fray',
        caption: 'Down on the flagstones nobody could pin Tala’s shadow; her soaring strikes descended like highland squalls from clear skies.',
      },
      {
        heading: 'II · Home Among the Ridges',
        caption: `She climbs back to ${stageNames.terraces} in a single breathless afternoon, greeting the terraced valleys where her footwork was born.`,
      },
      {
        heading: 'III · Horizon Calling',
        caption: 'Perched on the highest stone ledge, Tala watches distant islands shimmer beyond the clouds—already dreaming of the next challenge.',
        quote: '“Mula sa tuktok ng bundok, abot-tanaw na ang susunod na hamon.”',
      },
    ],
  },
  Tomas: {
    fighter: 'Tomas',
    issueNumber: '11',
    title: 'Asin ng Araw',
    subtitle: 'Salt of the Sun',
    homeStage: homeStageFor('Tomas'),
    panels: [
      {
        heading: 'I · Measured Harvest',
        caption: 'Every rushdown challenger met the patient sweep of Tomas’s bamboo rake; none could break his footing across the islands.',
      },
      {
        heading: 'II · Back to the Pans',
        caption: `By noon he returns to ${stageNames.saltpans}, stacking fresh crystalline pyramids beside the boardwalk while the tide settles into glass.`,
      },
      {
        heading: 'III · Clear Reflection',
        caption: 'Tomas lifts his salakot against the noon glare, watching clouds drift across the salt mirrors—proof that patience outlasts every storm.',
        quote: '“Ang asin ay hindi minamadali—sa init ng araw at tiyaga, tumitibay ang ani.”',
      },
    ],
  },
  Dalisay: {
    fighter: 'Dalisay',
    issueNumber: '12',
    title: 'Lubid ng Bangin',
    subtitle: 'Tether of the Gorge',
    homeStage: homeStageFor('Dalisay'),
    panels: [
      {
        heading: 'I · Steady Crossing',
        caption: 'No rival could outrun the crack of Dalisay’s weighted hemp tether; every lunge met a coiled pull and an airborne counter.',
      },
      {
        heading: 'II · Above the Mist',
        caption: `By sunrise she returns to ${stageNames.canyon}, tightening each weathered suspension knot as highland clouds curl beneath the planks.`,
      },
      {
        heading: 'III · Unbroken Line',
        caption: 'Dalisay coils her rope across her forearm and watches travelers cross safely from ridge to ridge—her line holding firm against the gorge wind.',
        quote: '“Kapag matibay ang kapit sa lubid, kahit pinakamalalim na bangin ay tatawirin.”',
      },
    ],
  },
  Nardo: {
    fighter: 'Nardo',
    issueNumber: '13',
    title: 'Batingaw sa Dilim',
    subtitle: 'Bell in the Squall',
    homeStage: homeStageFor('Nardo'),
    panels: [
      {
        heading: 'I · Sound Through the Gale',
        caption: 'Challenger after challenger surged like high tide, only to break against the resonant brass ring of Nardo’s storm-bell pole.',
      },
      {
        heading: 'II · Return to the Point',
        caption: `As dusk deepens he climbs back to ${stageNames.beacon}, trimming the lantern wick before the first monsoon squall reaches the reef.`,
      },
      {
        heading: 'III · Guiding Light',
        caption: 'Nardo strikes the cliffside bell once—a clear bronze chord rolling out across dark water to guide distant fishing boats home.',
        quote: '“Habang tumutunog ang batingaw at nagliliwanag ang parola, walang bangkang mawawala sa dilim.”',
      },
    ],
  },
  Pilar: {
    fighter: 'Pilar',
    issueNumber: '14',
    title: 'Usok ng Balete',
    subtitle: 'Smoke of the Banyan',
    homeStage: homeStageFor('Pilar'),
    panels: [
      {
        heading: 'I · Sleight of Shade',
        caption: 'Opponents swung at trailing wisps of kamangyan while Pilar’s brass pestle landed cleanly from the blind side.',
      },
      {
        heading: 'II · Quiet Courtyard',
        caption: `By morning she returns to ${stageNames.banyan}, grinding fresh lagundi and resin beside the mossy altar lanterns as sunlight pierces the canopy.`,
      },
      {
        heading: 'III · Remedy and Balance',
        caption: 'Pilar sets a small wrapped poultice on the stone ledge for whoever seeks healing—reminding the islands that swift hands can both strike and mend.',
        quote: '“Ang halamang marunong magpagaling, marunong ding magturo ng leksyon.”',
      },
    ],
  },
  Ramon: {
    fighter: 'Ramon',
    issueNumber: '15',
    title: 'Dalawang Bahi',
    subtitle: 'Twin Hardwood Rhythm',
    homeStage: homeStageFor('Ramon'),
    panels: [
      {
        heading: 'I · Unbroken Sinawali',
        caption: 'Every heavy blow and clever feint across the archipelago met the crossed snap of Ramon’s twin bahi sticks, turned back in a heartbeat.',
      },
      {
        heading: 'II · Dusk Over the Cane',
        caption: `As twilight cools the fields he returns to ${stageNames.canefield}, drilling crisp double-stick arcs along the packed-earth clearing beside the harvest cart.`,
      },
      {
        heading: 'III · The Sharpest Edge',
        caption: 'Ramon salutes the darkening ridge with crossed bahi, embers drifting past his shoulders—ready for any master who steps into the clearing next.',
        quote: '“Hindi sa lakas nasusukat ang doble-baston—kundi sa linaw ng mata at kumpas ng kamay.”',
      },
    ],
  },
}

export function getFighterEpilogue(fighter: FighterName): FighterEpilogue {
  return fighterEpilogues[fighter]
}
