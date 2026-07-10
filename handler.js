const db = require('./lib/db')
const { box } = require('./lib/ui')
const { summon, PITY_LIMIT } = require('./game/gacha')
const { climb } = require('./game/battle')
const { stars, heroPower, expNeeded } = require('./game/heroes')

const PREFIX = '.'
const DAILY_GEMS = 300
const DAY_MS = 24 * 60 * 60 * 1000

function getText(msg) {
  const m = msg.message
  return (
    m.conversation ||
    m.extendedTextMessage?.text ||
    m.imageMessage?.caption ||
    m.videoMessage?.caption ||
    ''
  )
}

const MENU = box('PICK ME UP', [
  '_Summon heroes. Climb the tower._',
  '',
  `🎮 *${PREFIX}start* — become a Master`,
  `👤 *${PREFIX}profile* — your stats`,
  `🎁 *${PREFIX}daily* — 💎${DAILY_GEMS} every 24h`,
  '',
  `🔮 *${PREFIX}summon* — 1 pull (💎100)`,
  `🔮 *${PREFIX}summon10* — 10 pulls (💎900)`,
  `🎯 _pity: 5★ within ${PITY_LIMIT} pulls_`,
  '',
  `🦸 *${PREFIX}heroes* — your hero list`,
  `📜 *${PREFIX}hero <n>* — hero details`,
  `🛡️ *${PREFIX}party <n> <n> <n>* — set party`,
  `⚔️ *${PREFIX}climb* — fight your floor`
])

module.exports = async function handler(sock, msg) {
  const text = getText(msg).trim()
  if (!text.startsWith(PREFIX)) return

  const jid = msg.key.remoteJid
  const sender = msg.key.participant || msg.key.remoteJid
  const pushName = msg.pushName || 'Master'

  const [rawCmd, ...args] = text.slice(PREFIX.length).trim().split(/\s+/)
  const cmd = rawCmd.toLowerCase()

  const reply = (t) => sock.sendMessage(jid, { text: t }, { quoted: msg })

  const store = db.load()
  let player = db.getPlayer(store, sender)

  // commands that don't need a profile
  if (cmd === 'menu' || cmd === 'help') return reply(MENU)

  if (cmd === 'start') {
    if (player) return reply(`You're already a Master, *${player.name}*. Type ${PREFIX}menu.`)
    player = db.createPlayer(store, sender, pushName)
    return reply(box('NEW MASTER', [
      `👤 *Name:* ${pushName}`,
      `💎 *Gems:* ${player.gems}`,
      `💰 *Gold:* ${player.gold}`,
      '',
      `1️⃣ *${PREFIX}summon10*`,
      `2️⃣ *${PREFIX}party 1 2 3*`,
      `3️⃣ *${PREFIX}climb*`,
      '',
      `📜 all commands: *${PREFIX}menu*`
    ]))
  }

  if (!player) return reply(`You're not registered yet! Type *${PREFIX}start* first.`)

  switch (cmd) {
    case 'profile': {
      const best = player.heroes.reduce((a, b) => (b.rarity > (a?.rarity || 0) ? b : a), null)
      return reply(box('MASTER PROFILE', [
        `👤 *Name:* ${player.name}`,
        `🗼 *Floor:* ${player.floor}`,
        `💎 *Gems:* ${player.gems}`,
        `💰 *Gold:* ${player.gold}`,
        `🦸 *Heroes:* ${player.heroes.length}`,
        `🎯 *Pity:* ${player.pity}/${PITY_LIMIT}`,
        ...(best ? [`🏅 *Best:* ${stars(best.rarity)} ${best.name} (Lv.${best.level})`] : [])
      ]))
    }

    case 'daily': {
      const now = Date.now()
      if (now - player.lastDaily < DAY_MS) {
        const hrs = Math.ceil((DAY_MS - (now - player.lastDaily)) / 3600000)
        return reply(box('DAILY REWARD', [
          `⏳ *Status:* already claimed`,
          `🕐 *Next claim:* ~${hrs}h`
        ]))
      }
      player.lastDaily = now
      player.gems += DAILY_GEMS
      db.save(store)
      return reply(box('DAILY REWARD', [
        `🎁 *Claimed:* +💎${DAILY_GEMS}`,
        `💎 *Total:* ${player.gems}`
      ]))
    }

    case 'summon':
    case 'pull': {
      const res = summon(player, 1)
      if (res.error) return reply(res.error)
      db.save(store)
      return reply(res.text)
    }

    case 'summon10':
    case 'pull10': {
      const res = summon(player, 10)
      if (res.error) return reply(res.error)
      db.save(store)
      return reply(res.text)
    }

    case 'heroes': {
      if (player.heroes.length === 0) return reply(`No heroes yet! Try *${PREFIX}summon*.`)
      const lines = player.heroes.map((h, i) => {
        const inParty = player.party.includes(i) ? ' 🛡️' : ''
        return `*${i + 1}.* ${stars(h.rarity)} ${h.name} — Lv.${h.level}${inParty}`
      })
      return reply(box('YOUR HEROES', [
        ...lines,
        '',
        '🛡️ = in party',
        `set party: *${PREFIX}party 1 2 3*`
      ]))
    }

    case 'hero': {
      const n = parseInt(args[0])
      const h = player.heroes[n - 1]
      if (!h) return reply(`Invalid number. Check *${PREFIX}heroes*.`)
      const p = heroPower(h)
      return reply(box('HERO INFO', [
        `${stars(h.rarity)} *${h.name}*`,
        '',
        `🎭 *Class:* ${h.class}`,
        `📈 *Level:* ${h.level}`,
        `✨ *EXP:* ${h.exp || 0}/${expNeeded(h.level)}`,
        `⚔️ *ATK:* ${p.atk}`,
        `❤️ *HP:* ${p.hp}`
      ]))
    }

    case 'party': {
      if (args.length === 0) {
        if (player.party.length === 0) return reply(`No party set. Use *${PREFIX}party 1 2 3*.`)
        const names = player.party.map(i => player.heroes[i]?.name || '???')
        return reply(box('BATTLE PARTY', names.map((n, i) => `${i + 1}️⃣ *${n}*`)))
      }
      const picks = args.slice(0, 3).map(a => parseInt(a) - 1)
      if (picks.some(i => isNaN(i) || !player.heroes[i])) {
        return reply(`Invalid hero number(s). Check *${PREFIX}heroes*.`)
      }
      player.party = [...new Set(picks)]
      db.save(store)
      const names = player.party.map(i => player.heroes[i].name)
      return reply(box('BATTLE PARTY', [
        ...names.map((n, i) => `${i + 1}️⃣ *${n}*`),
        '',
        `⚔️ ready — *${PREFIX}climb*!`
      ]))
    }

    case 'climb':
    case 'battle': {
      const res = climb(player)
      if (res.error) return reply(res.error)
      db.save(store)
      return reply(res.text)
    }

    default:
      return // unknown command — stay silent so we don't spam groups
  }
}
