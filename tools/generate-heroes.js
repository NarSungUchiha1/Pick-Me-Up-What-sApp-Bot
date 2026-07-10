// Generates game/heroes-data.json with 1000+ unique heroes.
// Run: node tools/generate-heroes.js
// The 19 canon heroes stay at the front of each pool; everything else is procedural.

const fs = require('fs')
const path = require('path')

const CANON = {
  1: [
    { id: 'militia', name: 'Militia Recruit', class: 'Warrior', atk: 8, hp: 60 },
    { id: 'slinger', name: 'Stone Slinger', class: 'Ranger', atk: 10, hp: 45 },
    { id: 'novice', name: 'Novice Adept', class: 'Mage', atk: 12, hp: 38 },
    { id: 'farmboy', name: 'Farmboy with a Pitchfork', class: 'Warrior', atk: 9, hp: 55 },
    { id: 'acolyte', name: 'Wandering Acolyte', class: 'Healer', atk: 6, hp: 50 }
  ],
  2: [
    { id: 'guard', name: 'Fortress Guard', class: 'Tank', atk: 12, hp: 95 },
    { id: 'hunter', name: 'Gray Wolf Hunter', class: 'Ranger', atk: 17, hp: 60 },
    { id: 'pyro', name: 'Pyromancer Initiate', class: 'Mage', atk: 20, hp: 48 },
    { id: 'sister', name: 'Battle Sister', class: 'Healer', atk: 11, hp: 70 }
  ],
  3: [
    { id: 'knight', name: 'Ironclad Knight', class: 'Tank', atk: 18, hp: 150 },
    { id: 'assassin', name: 'Nightveil Assassin', class: 'Rogue', atk: 30, hp: 70 },
    { id: 'stormcaller', name: 'Stormcaller', class: 'Mage', atk: 32, hp: 65 },
    { id: 'oracle', name: 'Oracle of Dawn', class: 'Healer', atk: 16, hp: 100 }
  ],
  4: [
    { id: 'dragoon', name: 'Crimson Dragoon', class: 'Warrior', atk: 45, hp: 180 },
    { id: 'frostqueen', name: 'Frost Queen Elissa', class: 'Mage', atk: 55, hp: 120 },
    { id: 'shadowlord', name: 'Shadowlord Kain', class: 'Rogue', atk: 60, hp: 100 }
  ],
  5: [
    { id: 'loki', name: 'Loki, the Diligent One', class: 'Strategist', atk: 80, hp: 220 },
    { id: 'valkyrie', name: 'Valkyrie of the Ninth Sky', class: 'Warrior', atk: 75, hp: 260 },
    { id: 'archmage', name: 'Archmage of the Void', class: 'Mage', atk: 95, hp: 160 }
  ]
}

// how many heroes per rarity (canon included)
const TARGET = { 1: 400, 2: 280, 3: 200, 4: 130, 5: 60 } // = 1070

const CLASSES = {
  Warrior: { atk: 1.0, hp: 1.15 },
  Tank: { atk: 0.6, hp: 1.75 },
  Ranger: { atk: 1.2, hp: 0.85 },
  Mage: { atk: 1.4, hp: 0.7 },
  Healer: { atk: 0.65, hp: 1.1 },
  Rogue: { atk: 1.55, hp: 0.6 },
  Lancer: { atk: 1.15, hp: 0.95 },
  Berserker: { atk: 1.45, hp: 0.9 },
  Paladin: { atk: 0.85, hp: 1.5 },
  Summoner: { atk: 1.25, hp: 0.8 },
  Bard: { atk: 0.8, hp: 0.95 },
  Monk: { atk: 1.05, hp: 1.05 }
}

// stat budget per rarity (before class modifier and variance)
const BASE = {
  1: { atk: 10, hp: 50 },
  2: { atk: 15, hp: 72 },
  3: { atk: 25, hp: 98 },
  4: { atk: 50, hp: 145 },
  5: { atk: 85, hp: 210 }
}

const GIVEN = [
  'Aeron', 'Alina', 'Aldric', 'Amara', 'Ansel', 'Aria', 'Arlen', 'Astra', 'Auren', 'Avira',
  'Baldur', 'Beatrix', 'Bram', 'Brenna', 'Caden', 'Calia', 'Cassius', 'Celine', 'Cormac', 'Cyra',
  'Dain', 'Dahlia', 'Darius', 'Delia', 'Dorian', 'Draven', 'Edda', 'Eldric', 'Elowen', 'Emrys',
  'Fenris', 'Fiora', 'Florian', 'Freya', 'Gaius', 'Galen', 'Gideon', 'Gwyn', 'Hadria', 'Hale',
  'Idris', 'Ilsa', 'Ingrid', 'Isolde', 'Jarek', 'Jorah', 'Kaelen', 'Kaida', 'Kestrel', 'Kira',
  'Lazlo', 'Leif', 'Lenore', 'Lucan', 'Lyra', 'Maeve', 'Magnus', 'Mira', 'Morgana', 'Nadia',
  'Nero', 'Nyssa', 'Oberon', 'Odessa', 'Orin', 'Osric', 'Petra', 'Quinn', 'Ragna', 'Ravenna',
  'Rhea', 'Roland', 'Rowan', 'Saber', 'Sable', 'Selene', 'Seren', 'Sigrun', 'Silas', 'Sorin',
  'Talia', 'Tamsin', 'Thane', 'Theron', 'Tobias', 'Ulric', 'Una', 'Vale', 'Varek', 'Vesna',
  'Viggo', 'Wren', 'Wystan', 'Xander', 'Yara', 'Yorick', 'Ysolde', 'Zara', 'Zephyr', 'Zoran'
]

// 1★ stays mundane and a little sad, higher rarities get grander.
const TITLES = {
  1: [
    'the Unpaid', 'of the Back Alley', 'the Straggler', 'with a Rusty Blade', 'the Conscript',
    'the Stablehand', 'of the Muddy Road', 'the Apprentice', 'the Doorkeeper', 'the Luckless',
    'the Errand Runner', 'of the Village Well', 'the Third Reserve', 'the Torchbearer', 'the Grave Digger',
    'the Potato Farmer', 'with One Boot', 'the Deserter', 'the Fishmonger', 'of the Cheap Tavern',
    'the Lamplighter', 'the Rat Catcher', 'the Bag Carrier', 'the Half-Trained', 'the Substitute'
  ],
  2: [
    'the Steadfast', 'of the Gray Hills', 'the Watchful', 'the Road Warden', 'of the River Post',
    'the Caravan Guard', 'the Tracker', 'of the Old Wall', 'the Sellsword', 'the Pathfinder',
    'the Shieldhand', 'of the Border Keep', 'the Nightpatrol', 'the Quartermaster', 'the Veteran',
    'the Longstrider', 'of the Ashen Field', 'the Trapmaster', 'the Vanguard', 'the Bannerman'
  ],
  3: [
    'the Ironsworn', 'of the Silver Order', 'the Stormtouched', 'the Duelist', 'of the High Court',
    'the Flameheart', 'the Windblade', 'of the Deep Woods', 'the Runebound', 'the Falconer',
    'the Wolfslayer', 'of the Third Legion', 'the Moonlit', 'the Spellbreaker', 'the Grim',
    'the Thunderborn', 'of the Sunken City', 'the Hexguard', 'the Bladedancer', 'the Relentless'
  ],
  4: [
    'the Dragonmarked', 'of the Crimson Pact', 'the Voidwalker', 'Bane of Giants', 'the Starforged',
    'of the Eternal Watch', 'the Soulrender', 'the Dawnbringer', 'of the Frozen Throne', 'the Umbral',
    'the Worldstrider', 'Herald of Storms', 'the Lionhearted', 'of the Ninth Gate', 'the Fateweaver',
    'the Nightsovereign', 'Scourge of the Deep', 'the Astralborn', 'of the Burning Crown', 'the Deathless'
  ],
  5: [
    'the Transcendent', 'Sovereign of the Tower', 'the World-Ender', 'Avatar of the Abyss', 'the First Flame',
    'Keeper of the Last Gate', 'the Godslayer', 'Empress of the Void', 'the Origin', 'Bearer of the Black Sun',
    'the Unwritten', 'Warden of Eternity', 'the Apocalypse', 'Saint of the Silent Choir', 'the Absolute'
  ]
}

function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const rand = mulberry32(20260710) // fixed seed → same roster every run

function pick(arr) { return arr[Math.floor(rand() * arr.length)] }

const classNames = Object.keys(CLASSES)
const usedNames = new Set()
const usedIds = new Set()
for (const r of Object.keys(CANON)) {
  for (const h of CANON[r]) { usedNames.add(h.name); usedIds.add(h.id) }
}

function makeHero(rarity, n) {
  let name
  do {
    name = `${pick(GIVEN)} ${pick(TITLES[rarity])}`
  } while (usedNames.has(name))
  usedNames.add(name)

  let id = `g${rarity}_${name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')}`
  if (usedIds.has(id)) id += `_${n}`
  usedIds.add(id)

  const cls = pick(classNames)
  const mod = CLASSES[cls]
  const vary = () => 0.85 + rand() * 0.3
  return {
    id,
    name,
    class: cls,
    atk: Math.max(3, Math.round(BASE[rarity].atk * mod.atk * vary())),
    hp: Math.max(20, Math.round(BASE[rarity].hp * mod.hp * vary()))
  }
}

const out = {}
let total = 0
for (const rarity of [1, 2, 3, 4, 5]) {
  const pool = [...CANON[rarity]]
  while (pool.length < TARGET[rarity]) pool.push(makeHero(rarity, pool.length))
  out[rarity] = pool
  total += pool.length
  console.log(`${rarity}★: ${pool.length} heroes`)
}

const dest = path.join(__dirname, '..', 'game', 'heroes-data.json')
fs.writeFileSync(dest, JSON.stringify(out))
console.log(`\nTotal: ${total} heroes → ${dest}`)
