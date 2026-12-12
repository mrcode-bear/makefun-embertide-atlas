// Embertide Atlas — every card, foe, relic and shore-event in the run.
// Effects are data, not code paths: the engine in main.js reads these fields.
//   dmg / hits   damage per hit and how many hits (targeted unless all:true)
//   block        block gained this turn          heal    hit points restored
//   draw         cards drawn                     energy  energy gained now
//   strength     permanent +damage this combat   weak    foe deals 25% less
//   frail        foe's block is 25% weaker       poison  damage at foe turn start
//   vuln         foe takes 50% more damage       exhaust leaves the combat
//   selfDmg      the price of power              gold    coins found mid-fight
//   tide         raises the Rising Tide meter   surge   unleash the tide now
//
// The Rising Tide: every turn the water climbs one step. At 3 it surges —
// 5 damage to ALL enemies and draw 1 — then falls back to 0. Tide cards
// hurry it along, so a deck can be built around timing the flood.

export const CARDS = {
  // ---- the starting deck: a cartographer's tools ----
  inkLance:   { name:'Ink Lance', cost:1, type:'attack', rarity:'starter', art:'lance',
    text:'Deal <b>6</b> damage.', fx:{ dmg:6 } },
  tidewall:   { name:'Tidewall', cost:1, type:'skill', rarity:'starter', art:'wave',
    text:'Gain <b>5</b> Block.', fx:{ block:5 } },
  compassCut: { name:'Compass Cut', cost:1, type:'attack', rarity:'starter', art:'compass',
    text:'Deal <b>4</b> damage. Draw <b>1</b> card.', fx:{ dmg:4, draw:1 } },

  // ---- common finds along the shore ----
  emberHook:  { name:'Ember Hook', cost:1, type:'attack', rarity:'common', art:'hook',
    text:'Deal <b>8</b> damage.', fx:{ dmg:8 } },
  saltWard:   { name:'Salt Ward', cost:1, type:'skill', rarity:'common', art:'ward',
    text:'Gain <b>8</b> Block.', fx:{ block:8 } },
  gullFeint:  { name:'Gull Feint', cost:0, type:'attack', rarity:'common', art:'gull',
    text:'Deal <b>3</b> damage. Apply <b>1 Weak</b>.', fx:{ dmg:3, weak:1 } },
  lanternOil: { name:'Lantern Oil', cost:0, type:'skill', rarity:'common', art:'lantern', exhaust:true,
    text:'Gain <b>1</b> Energy. <i>Exhaust.</i>', fx:{ energy:1 } },
  netMend:    { name:'Net Mend', cost:1, type:'skill', rarity:'common', art:'net',
    text:'Gain <b>4</b> Block. Draw <b>2</b> cards.', fx:{ block:4, draw:2 } },
  barnacleBite:{ name:'Barnacle Bite', cost:1, type:'attack', rarity:'common', art:'shell',
    text:'Deal <b>5</b> damage. Apply <b>3 Poison</b>.', fx:{ dmg:5, poison:3 } },
  chartTheDeep:{ name:'Chart the Deep', cost:1, type:'skill', rarity:'common', art:'map',
    text:'Draw <b>3</b> cards.', fx:{ draw:3 } },
  riptide:    { name:'Riptide', cost:1, type:'attack', rarity:'common', art:'wave', all:true,
    text:'Deal <b>4</b> damage to <b>ALL</b> enemies.', fx:{ dmg:4 } },
  tidecaller: { name:'Tidecaller', cost:1, type:'skill', rarity:'common', art:'wave',
    text:'Gain <b>4</b> Block. <b>+2 Tide</b>.', fx:{ block:4, tide:2 } },

  // ---- uncommon: stranger ink ----
  twinHarpoons:{ name:'Twin Harpoons', cost:1, type:'attack', rarity:'uncommon', art:'harpoon',
    text:'Deal <b>4</b> damage <b>twice</b>.', fx:{ dmg:4, hits:2 } },
  drownedBell:{ name:'Drowned Bell', cost:2, type:'attack', rarity:'uncommon', art:'bell', all:true,
    text:'Deal <b>9</b> damage to <b>ALL</b> enemies. Apply <b>1 Weak</b> to all.', fx:{ dmg:9, weak:1 } },
  glassEelVenom:{ name:'Glass-Eel Venom', cost:1, type:'skill', rarity:'uncommon', art:'eel',
    text:'Apply <b>7 Poison</b>.', fx:{ poison:7 } },
  anchorDrop: { name:'Anchor Drop', cost:2, type:'attack', rarity:'uncommon', art:'anchor',
    text:'Deal <b>14</b> damage. Apply <b>2 Vulnerable</b>.', fx:{ dmg:14, vuln:2 } },
  stormLedger:{ name:'Storm Ledger', cost:1, type:'power', rarity:'uncommon', art:'ledger',
    text:'Gain <b>2 Strength</b> this combat.', fx:{ strength:2 } },
  fogVeil:    { name:'Fog Veil', cost:1, type:'skill', rarity:'uncommon', art:'fog',
    text:'Gain <b>6</b> Block. Apply <b>2 Weak</b> to a foe.', fx:{ block:6, weak:2 } },
  salvage:    { name:'Salvage Rights', cost:1, type:'skill', rarity:'uncommon', art:'coin', exhaust:true,
    text:'Gain <b>25</b> gold. Draw <b>1</b> card. <i>Exhaust.</i>', fx:{ gold:25, draw:1 } },
  secondWind: { name:'Second Wind', cost:1, type:'skill', rarity:'uncommon', art:'wind', exhaust:true,
    text:'Heal <b>6</b> HP. <i>Exhaust.</i>', fx:{ heal:6 } },
  undertow:   { name:'Undertow', cost:1, type:'attack', rarity:'uncommon', art:'storm',
    text:'Deal <b>6</b> damage. <b>+1 Tide</b>.', fx:{ dmg:6, tide:1 } },
  moonlitReef:{ name:'Moonlit Reef', cost:2, type:'power', rarity:'uncommon', art:'ward',
    text:'Gain <b>1 Strength</b>. <b>+2 Tide</b>.', fx:{ strength:1, tide:2 } },

  // ---- rare: the pages everyone fights over ----
  leviathanPage:{ name:'Leviathan Page', cost:3, type:'attack', rarity:'rare', art:'leviathan',
    text:'Deal <b>26</b> damage.', fx:{ dmg:26 } },
  emberCrown: { name:'Ember Crown', cost:2, type:'power', rarity:'rare', art:'crown',
    text:'Gain <b>3 Strength</b>. Lose <b>3</b> HP.', fx:{ strength:3, selfDmg:3 } },
  maelstrom:  { name:'Maelstrom', cost:2, type:'attack', rarity:'rare', art:'storm', all:true,
    text:'Deal <b>7</b> damage to <b>ALL</b> enemies <b>twice</b>.', fx:{ dmg:7, hits:2 } },
  atlasHeart: { name:'Atlas Heart', cost:2, type:'skill', rarity:'rare', art:'heart', exhaust:true,
    text:'Gain <b>14</b> Block. Heal <b>4</b> HP. Draw <b>1</b>. <i>Exhaust.</i>',
    fx:{ block:14, heal:4, draw:1 } },
  kingsRansom:{ name:"King's Ransom", cost:0, type:'skill', rarity:'rare', art:'coin', exhaust:true,
    text:'Gain <b>2</b> Energy. Draw <b>2</b> cards. <i>Exhaust.</i>', fx:{ energy:2, draw:2 } },
  floodgate:  { name:'Floodgate', cost:2, type:'skill', rarity:'rare', art:'anchor',
    text:'Gain <b>10</b> Block. <b>Surge</b> the tide now.', fx:{ block:10, surge:true } },
};

export const STARTER_DECK = [
  'inkLance','inkLance','inkLance','inkLance','inkLance',
  'tidewall','tidewall','tidewall','tidewall',
  'compassCut',
];

export const REWARD_POOL = Object.keys(CARDS).filter(
  (id) => CARDS[id].rarity !== 'starter',
);

// A foe's intent cycle is read left to right, then loops. Intents are shown
// to the player before they act — planning around them is the game.
export const ENEMIES = {
  glassEel: { name:'Glass Eel', hp:[26,32], art:'eel', hue:'#7fd4c9',
    intents:[ {kind:'attack', dmg:7}, {kind:'poison', amt:3, label:'Venom spit'},
              {kind:'attack', dmg:9} ] },
  barnacleBrute:{ name:'Barnacle Brute', hp:[40,48], art:'brute', hue:'#c9a86a',
    intents:[ {kind:'attack', dmg:8}, {kind:'block', amt:10, label:'Shell up'},
              {kind:'attack', dmg:12} ] },
  bellWraith:{ name:'Bell Wraith', hp:[30,36], art:'wraith', hue:'#9a7bff',
    intents:[ {kind:'debuff', weak:1, label:'Toll of dread'}, {kind:'attack', dmg:8},
              {kind:'attack', dmg:6, hits:2} ] },
  tideCultist:{ name:'Tide Cultist', hp:[28,34], art:'cultist', hue:'#4fb3a9',
    intents:[ {kind:'buff', strength:2, label:'Chant of rising'}, {kind:'attack', dmg:7},
              {kind:'attack', dmg:10} ] },
  inkSquid:  { name:'Ink Squid', hp:[34,42], art:'squid', hue:'#5b7fd4',
    intents:[ {kind:'attack', dmg:6, hits:2}, {kind:'debuff', frail:2, label:'Ink cloud'},
              {kind:'attack', dmg:11} ] },
  reefKnight:{ name:'Reef Knight', hp:[52,60], art:'knight', hue:'#e4574e', elite:true,
    intents:[ {kind:'attack', dmg:11}, {kind:'block', amt:14, label:'Coral guard'},
              {kind:'attack', dmg:8, hits:2}, {kind:'buff', strength:2, label:'Sharpen'} ] },
  drownedQueen:{ name:'The Drowned Queen', hp:[96,96], art:'queen', hue:'#f4c95d', boss:true,
    intents:[ {kind:'attack', dmg:12}, {kind:'debuff', weak:2, frail:1, label:'Royal decree'},
              {kind:'attack', dmg:7, hits:3}, {kind:'block', amt:18, label:'Pearl aegis'},
              {kind:'buff', strength:3, label:'The tide obeys'} ],
    // At half health the Queen stops toying: the second tide is all teeth.
    intents2:[ {kind:'attack', dmg:9, hits:2}, {kind:'attack', dmg:16},
               {kind:'buff', strength:2, label:'Second tide'},
               {kind:'attack', dmg:8, hits:3} ] },
};

export const RELICS = [
  { id:'brassCompass', name:'Brass Compass', icon:'🧭',
    text:'Draw 1 extra card on the first turn of each combat.' },
  { id:'emberLantern', name:'Ember Lantern', icon:'🏮',
    text:'Start each combat with 6 Block.' },
  { id:'sailorsKnot', name:"Sailor's Knot", icon:'🪢',
    text:'Heal 4 HP after every victory.' },
  { id:'goldenHook', name:'Golden Hook', icon:'🪝',
    text:'Earn 40% more gold from victories.' },
  { id:'stormPearl', name:'Storm Pearl', icon:'🔮',
    text:'+1 Energy on the first turn of each combat.' },
  { id:'ironKeel', name:'Iron Keel', icon:'⚓',
    text:'+12 Max HP, and heal 12 now.' },
  { id:'tidePearl', name:'Tide Pearl', icon:'🌊',
    text:'Start each combat with the tide already at 1.' },
];

export const EVENTS = [
  { id:'shrine', icon:'🕯️', title:'The Candle Shrine',
    text:'A shrine of ship-candles burns under the water, impossibly lit. ' +
         'An offering bowl waits, carved with a single word: GIVE.',
    choices:[
      { label:'Offer 30 gold', need:{ gold:30 }, fx:{ gold:-30, heal:16 },
        result:'The flames bow toward you. Warmth knits your wounds (+16 HP).' },
      { label:'Take a candle', fx:{ relic:true },
        result:'You pocket a candle that never goes out. Something, somewhere, notices.' },
      { label:'Leave it be', fx:{}, result:'You chart the shrine and sail on, unblessed and unburned.' },
    ] },
  { id:'wreck', icon:'🚢', title:'The Upside-Down Wreck',
    text:'A brig hangs keel-up in the shallows, its hold breathing with the tide. ' +
         'Something glitters between the ribs of the hull.',
    choices:[
      { label:'Dive for the glitter', fx:{ gold:55, selfDmg:6 },
        result:'Gold! And a barnacle rake across the ribs for your trouble (+55 gold, −6 HP).' },
      { label:'Pry a card from the logbook', fx:{ card:true },
        result:'The captain\'s last page is a technique, not a confession. You learn it.' },
      { label:'Sail past', fx:{ heal:5 }, result:'A calm reach of water. You rest your oar-arm (+5 HP).' },
    ] },
  { id:'cartographer', icon:'🗺️', title:'The Other Cartographer',
    text:'A figure in a diving bell is mapping the same drowned streets. ' +
         '"Trade you," the voice crackles. "My margin notes for your ballast."',
    choices:[
      { label:'Trade: lose a card, gain a rare one', fx:{ tradeRare:true },
        result:'The notes are worth every page. A rare technique joins your atlas.' },
      { label:'Ask about the Queen', fx:{ heal:8 },
        result:'"She counts your cards, dear. Bring block, and bring nerve." (+8 HP of resolve.)' },
      { label:'Race her to the next buoy', fx:{ gold:35 },
        result:'You win by a lantern-length. She pays up, laughing through the brass.' },
    ] },
];
