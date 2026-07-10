const { HEROES, stars } = require('./heroes')
const { box } = require('../lib/ui')

// Rates: brutal, like the real thing.
const RATES = [
  { rarity: 5, chance: 0.015 },
  { rarity: 4, chance: 0.055 },
  { rarity: 3, chance: 0.13 },
  { rarity: 2, chance: 0.30 },
  { rarity: 1, chance: 0.50 }
]

const COST_SINGLE = 100
const COST_MULTI = 900 // 10-pull discount
const PITY_LIMIT = 50  // guaranteed 5★ at 50 pulls without one

function rollRarity(player) {
  if (player.pity >= PITY_LIMIT - 1) return 5
  let roll = Math.random()
  for (const r of RATES) {
    if (roll < r.chance) return r.rarity
    roll -= r.chance
  }
  return 1
}

function pullOne(player) {
  const rarity = rollRarity(player)
  player.pity = rarity === 5 ? 0 : player.pity + 1

  const pool = HEROES[rarity]
  const base = pool[Math.floor(Math.random() * pool.length)]

  // duplicate → +1 level to existing copy instead of new hero
  const dupe = player.heroes.find(h => h.id === base.id)
  if (dupe) {
    dupe.level += 1
    return { ...base, rarity, dupe: true, level: dupe.level }
  }

  const hero = { id: base.id, name: base.name, class: base.class, atk: base.atk, hp: base.hp, rarity, level: 1, exp: 0 }
  player.heroes.push(hero)
  return { ...hero, dupe: false }
}

function summon(player, count) {
  const cost = count === 10 ? COST_MULTI : COST_SINGLE * count
  if (player.gems < cost) {
    return { error: `Not enough gems! Need 💎${cost}, you have 💎${player.gems}.` }
  }
  player.gems -= cost

  const results = []
  for (let i = 0; i < count; i++) results.push(pullOne(player))

  const lines = results.map(r => {
    const tag = r.dupe ? ` (dupe → Lv.${r.level})` : ' 🆕'
    return `${stars(r.rarity)} *${r.name}*${tag}`
  })

  const best = Math.max(...results.map(r => r.rarity))
  let flair = ''
  if (best === 5) flair = '\n\n🎆 *LEGENDARY SUMMON!* The gacha gods smile upon you.'
  else if (best === 4) flair = '\n\n✨ A rare light bursts from the summoning circle!'
  else if (best === 1 && results.every(r => r.rarity === 1)) flair = '\n\n💀 All 1★... a true Pick Me Up experience.'

  return {
    text: box('SUMMON RESULTS', [
      ...lines,
      '',
      `💎 *Gems left:* ${player.gems}`,
      `🎯 *Pity:* ${player.pity}/${PITY_LIMIT}`
    ]) + flair
  }
}

module.exports = { summon, COST_SINGLE, COST_MULTI, PITY_LIMIT }
