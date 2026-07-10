// Shared box-drawing UI — every bot reply goes through this frame.
//   ╔═════〘 ✧ TITLE ✧ 〙═════╗
//   ┃✧ line
//   ┃
//   ╚═══════════════════════════╝

function box(title, lines) {
  const out = [`╔═════〘 ✧ ${title} ✧ 〙═════╗`]
  for (const l of lines) out.push(l === '' ? '┃' : `┃✧ ${l}`)
  out.push('╚═══════════════════════════╝')
  return out.join('\n')
}

module.exports = { box }
