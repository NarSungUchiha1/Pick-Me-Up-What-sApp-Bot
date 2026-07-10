// libsignal logs decryption noise directly to the console, bypassing pino.
// Filter it out so the panel console stays readable.
const NOISY = [
  'Closing session', 'Closing open session', 'SessionEntry',
  'Failed to decrypt', 'Bad MAC', 'Session error', 'Removing old closed session'
]
for (const level of ['log', 'info', 'warn', 'error', 'debug']) {
  const orig = console[level].bind(console)
  console[level] = (...args) => {
    const s = args.map(a => (typeof a === 'string' ? a : String(a?.message || ''))).join(' ')
    if (NOISY.some(n => s.includes(n))) return
    orig(...args)
  }
}

const {
  default: makeWASocket,
  useMultiFileAuthState,
  fetchLatestBaileysVersion,
  DisconnectReason
} = require('@whiskeysockets/baileys')
const { Boom } = require('@hapi/boom')
const pino = require('pino')
const qrcode = require('qrcode-terminal')
const handler = require('./handler')

async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState('./auth')
  const { version } = await fetchLatestBaileysVersion()

  const sock = makeWASocket({
    version,
    auth: state,
    logger: pino({ level: 'silent' }),
    browser: ['PickMeUp Bot', 'Chrome', '1.0.0']
  })

  sock.ev.on('creds.update', saveCreds)

  sock.ev.on('connection.update', (update) => {
    const { connection, lastDisconnect, qr } = update

    if (qr) {
      console.log('\nScan this QR with WhatsApp (Linked Devices):\n')
      qrcode.generate(qr, { small: true })
    }

    if (connection === 'close') {
      const statusCode = new Boom(lastDisconnect?.error)?.output?.statusCode
      if (statusCode === DisconnectReason.loggedOut) {
        console.log('Logged out. Delete the ./auth folder and restart to re-link.')
        process.exit(0)
      } else {
        console.log('Connection closed, reconnecting...')
        startBot()
      }
    }

    if (connection === 'open') {
      console.log('✅ PickMeUp bot connected! Send .menu in any chat.')
    }
  })

  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify') return
    for (const msg of messages) {
      if (!msg.message || msg.key.fromMe) continue
      try {
        await handler(sock, msg)
      } catch (err) {
        console.error('Handler error:', err)
      }
    }
  })
}

startBot()
