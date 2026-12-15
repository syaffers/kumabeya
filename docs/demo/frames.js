// Renders a scripted Claude Code session through the mod's own engine, frame
// by frame, as JSON for gif.py. macOS: osascript -l JavaScript frames.js <engine.ts>
ObjC.import('Foundation')

function read(p) {
  return $.NSString.stringWithContentsOfFileEncodingError(p, $.NSUTF8StringEncoding, null).js
}
var args = $.NSProcessInfo.processInfo.arguments.js.map(function (a) { return a.js })
eval(read(args[args.length - 1]).replace(/^\/\/ @ts-nocheck\n/, '').replace(/^export function kumaEngine/m, 'function kumaEngine'))

var eng = kumaEngine({ room: 'nagaya', shade: 'flat', hud: true })
var PROMPT = 'fix the flaky upload test and run it again'

// One step per tool call: the transcript line when it starts, Maku's action,
// how long he works at it once he gets there, and the result line.
var steps = [
  { act: 'study', hold: 22, call: 'Read(tests/upload.test.ts)', done: 'Read 142 lines' },
  { act: 'detective', hold: 34, call: 'Web Search("vitest flaky upload retry")', done: 'Did 1 search in 2s' },
  { act: 'edit', hold: 30, call: 'Update(src/upload.ts)', done: 'Updated src/upload.ts with 3 additions and 1 removal' },
  { act: 'cook', hold: 22, call: 'Bash(npm test -- upload)', done: 'Error: 1 failed, 11 passed', error: true },
  { act: 'edit', hold: 22, call: 'Update(src/upload.ts)', done: 'Updated src/upload.ts with 1 addition' },
  { act: 'cook', hold: 26, call: 'Bash(npm test -- upload)', done: '12 passed' },
]

var palette = {}, colors = []
function idx(c) {
  c = c || '#1d130c'
  if (palette[c] === undefined) { palette[c] = colors.length; colors.push(c) }
  return palette[c]
}

var frames = [], t = 0, score = 1262, combo = 0
var lines = [], typed = '', busy = false, word = ''

function shoot(act, n) {
  for (var k = 0; k < n; k++) {
    var f = eng.drive(act, ++t, { hud: 'LV' + (1 + Math.floor(score / 300)) + '  ' + score + 'pt', combo: combo })
    frames.push({
      px: f.px.map(idx).join(','),
      texts: f.texts.map(function (s) { return [s.x, s.y, s.text, s.color, s.bg || ''] }),
      lines: lines.slice(), typed: typed, busy: busy ? word : '',
    })
  }
}
// Play an action until Maku has walked there and worked `hold` frames.
function work(act, hold) {
  for (var guard = 0; guard < 400; guard++) {
    var f = eng.drive(act, t + 1, { hud: 'LV' + (1 + Math.floor(score / 300)) + '  ' + score + 'pt', combo: combo })
    t++
    frames.push({
      px: f.px.map(idx).join(','),
      texts: f.texts.map(function (s) { return [s.x, s.y, s.text, s.color, s.bg || ''] }),
      lines: lines.slice(), typed: typed, busy: busy ? word : '',
    })
    if (f.lt >= hold) return
  }
}

// The person types the prompt while Maku stretches.
work('idle', 6)
for (var i = 0; i <= PROMPT.length; i += 2) { typed = PROMPT.slice(0, i); shoot('idle', 1) }
typed = PROMPT
shoot('idle', 4)
lines.push(['prompt', PROMPT], ['', ''])
typed = ''
busy = true
word = 'Fixing the upload test'
work('tea', 14)

steps.forEach(function (s) {
  lines.push(['tool', s.call], ['run', 'Running…'])
  work(s.act, s.hold)
  lines.pop()
  lines[lines.length - 1] = [s.error ? 'toolerr' : 'toolok', s.call]
  if (s.error) {
    combo = 0
    lines.push(['err', s.done])
    work('surprise', 40)
  } else {
    combo++
    score++
    lines.push(['dim', s.done])
  }
})

lines.push(['', ''], ['answer', 'The upload test waits for the stream to close'], ['text', 'now; it passes 12 of 12.'])
busy = false
score += 10
work('bow', 30)
work('idle', 16)

JSON.stringify({ colors: colors, frames: frames })
