const fs = require('fs')
const path = require('path')

const FILE = path.join(__dirname, '..', 'data', 'players.json')

function load() {
  try {
    return JSON.parse(fs.readFileSync(FILE, 'utf8'))
  } catch {
    return {}
  }
}

function save(db) {
  fs.mkdirSync(path.dirname(FILE), { recursive: true })
  fs.writeFileSync(FILE, JSON.stringify(db, null, 2))
}

function getPlayer(db, jid) {
  return db[jid] || null
}

function createPlayer(db, jid, name) {
  db[jid] = {
    name,
    gems: 1500,
    gold: 500,
    floor: 1,
    pity: 0,
    lastDaily: 0,
    heroes: [],
    party: []
  }
  save(db)
  return db[jid]
}

module.exports = { load, save, getPlayer, createPlayer }
