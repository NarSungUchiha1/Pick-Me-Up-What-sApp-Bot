const { heroPower, expNeeded, stars } = require('./heroes')

const MONSTERS = [
  'Sewer Rat', 'Cave Goblin', 'Bone Soldier', 'Mud Golem', 'Dire Wolf',
  'Orc Raider', 'Venom Spider', 'Ghoul', 'Stone Gargoyle', 'Flame Imp'
]
const BOSSES = ['Goblin Chieftain', 'The Butcher', 'Lich Adjutant', 'Tower Warden', 'Abyss Herald']

function floorEnemy(floor) {
  const isBoss = floor % 10 === 0
  const name = isBoss
    ? BOSSES[Math.floor(floor / 10 - 1) % BOSSES.length]
    : MONSTERS[Math.floor(Math.random() * MONSTERS.length)]
  const scale = isBoss ? 1.8 : 1
  return {
    name: isBoss ? `👑 ${name} (BOSS)` : name,
    atk: Math.floor((10 + floor * 4) * scale),
    hp: Math.floor((80 + floor * 30) * scale),
    isBoss
  }
}

function climb(player) {
  if (player.party.length === 0) {
    return { error: 'You have no party! Use *.party 1 2 3* to assign heroes (see *.heroes* for numbers).' }
  }

  const party = player.party
    .map(i => player.heroes[i])
    .filter(Boolean)

  if (party.length === 0) {
    return { error: 'Your party is invalid. Re-set it with *.party* (see *.heroes*).' }
  }

  const floor = player.floor
  const enemy = floorEnemy(floor)

  let teamAtk = 0
  let teamHp = 0
  for (const h of party) {
    const p = heroPower(h)
    teamAtk += p.atk
    teamHp += p.hp
  }

  const log = [`⚔️ *FLOOR ${floor}* — ${enemy.name}`, `Enemy: ATK ${enemy.atk} / HP ${enemy.hp}`, `Party: ATK ${teamAtk} / HP ${teamHp}`, '']

  // simple turn-based sim
  let eHp = enemy.hp
  let tHp = teamHp
  let round = 1
  while (eHp > 0 && tHp > 0 && round <= 20) {
    const dmg = Math.floor(teamAtk * (0.85 + Math.random() * 0.3))
    eHp -= dmg
    if (eHp <= 0) { log.push(`R${round}: Your party strikes for ${dmg} — enemy down!`); break }
    const eDmg = Math.floor(enemy.atk * (0.85 + Math.random() * 0.3))
    tHp -= eDmg
    if (tHp <= 0) { log.push(`R${round}: ${enemy.name} hits back for ${eDmg} — party wiped!`); break }
    if (round <= 3) log.push(`R${round}: You deal ${dmg}, enemy deals ${eDmg}.`)
    round++
  }

  if (eHp <= 0) {
    const goldGain = 30 + floor * 12 + (enemy.isBoss ? 200 : 0)
    const gemGain = (enemy.isBoss ? 100 : 8 + Math.floor(floor / 3))
    const expGain = 20 + floor * 6

    player.gold += goldGain
    player.gems += gemGain
    player.floor += 1

    const levelUps = []
    for (const h of party) {
      h.exp = (h.exp || 0) + expGain
      while (h.exp >= expNeeded(h.level)) {
        h.exp -= expNeeded(h.level)
        h.level += 1
        levelUps.push(`📈 *${h.name}* → Lv.${h.level}`)
      }
    }

    log.push('', `🏆 *VICTORY!* Floor ${floor} cleared.`)
    log.push(`💰 +${goldGain} gold | 💎 +${gemGain} gems | ✨ +${expGain} EXP each`)
    if (levelUps.length) log.push(...levelUps)
    log.push('', `Next: Floor ${player.floor}${player.floor % 10 === 0 ? ' — ⚠️ BOSS FLOOR!' : ''}`)
  } else {
    log.push('', `☠️ *DEFEAT...* Floor ${floor} holds.`)
    log.push('Level up your heroes (.climb lower floors auto-retry), summon better ones, or fix your party.')
  }

  return { text: log.join('\n') }
}

module.exports = { climb }
