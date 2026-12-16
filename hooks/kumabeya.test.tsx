import { expect, test } from 'claude-code/testing'

declare const setTimeout: (fn: () => void, ms: number) => unknown
// A command as the person types it at the terminal's prompt.
const TYPED = { origin: { kind: 'composer' }, presentation: { isFullscreen: false, columns: 80 } } as const
const pause = () => new Promise<void>(r => setTimeout(r, 1))

const PANE = {
  plugin: 'kumabeya',
  component: 'Pane',
  requestId: 'kumabeya',
  surface: 'terminal',
  props: {
    title: 'kumabeya · Maku',
    isFocused: false,
    bodyColumns: 78,
    placement: 'inline',
    scroll: { offset: 0, bodyRows: 20 },
    view: {},
  },
} as const

function decode(cells: string, columns: number, rows: number) {
  const bytes = Uint8Array.from(atob(cells), c => c.charCodeAt(0))
  const words = new Uint32Array(bytes.buffer)
  expect(words.length).toBe(columns * rows * 3)
  return words
}

test('the pane draws the room as half-block cells, cropped to the body', async ($, on) => {
  on('command.register', () => ({ value: { command: 'kuma' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('ui.status', () => ({ value: undefined }))
  on('store.get', () => ({ value: undefined }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })

  const ui = await $.ui.mount(PANE)
  const raster = await ui.find({ type: 'Raster' })
  expect(raster?.props.columns).toBe(78)
  expect(raster?.props.rows).toBe(20)
  const words = decode(String(raster?.props.cells), 78, 20)
  // Mostly ▀ pixels, plus the HUD's text along the top row.
  let blocks = 0
  for (let i = 0; i < words.length; i += 3) if (words[i] === 0x2580) blocks++
  expect(blocks).toBeGreaterThan(78 * 20 - 40)
  const top = [...Array(30).keys()].map(x => String.fromCharCode(words[x * 3] ?? 32)).join('')
  expect(top).toContain('LV1')
  await ui.unmount()
})

test('tool calls add to the score kept from earlier sessions, and the timer repaints', async ($, on) => {
  const blits: { cells: string; columns?: number }[] = []
  on('command.register', () => ({ value: { command: 'kuma' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('ui.status', () => ({ value: undefined }))
  on('ui.blit', (_, e) => {
    blits.push(e as { cells: string; columns?: number })
    return { value: {} }
  })
  let ticks = 0
  let release: () => void = () => {}
  const gate = new Promise<void>(r => (release = r))
  // Stand in for the frame clock: hold each period until the calls are in.
  on('clock.every', async () => {
    await gate
    ticks++
    return ticks > 50 ? { deny: 'enough' } : { value: undefined }
  })
  let stored: { value: unknown; version: number } = { value: { score: 40 }, version: 3 }
  on('store.get', () => ({ value: stored.value, version: stored.version }))
  on('store.set', (_, e) => {
    if (e.ifVersion !== undefined && e.ifVersion !== stored.version) return { value: { isSet: false, version: stored.version } }
    stored = { value: e.value, version: stored.version + 1 }
    return { value: { isSet: true, version: stored.version } }
  })
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('tool.call', () => ({ result: {} }))
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const ui = await $.ui.mount(PANE)

  await $.tool.call({ tool: 'Bash', command: 'npm test' })
  await $.tool.call({ tool: 'Read', file_path: '/x' })
  release()
  for (let i = 0; i < 2000 && ticks <= 50; i++) await Promise.resolve()

  expect(blits.length).toBeGreaterThan(0)
  const last = blits[blits.length - 1]
  const words = decode(last?.cells ?? '', 78, 20)
  const top = [...Array(30).keys()].map(x => String.fromCharCode(words[x * 3] ?? 32)).join('')
  expect(top).toContain('42pt')
  expect(stored.value).toEqual({ score: 42 })
  await ui.unmount()
})

test('a refused repaint does not freeze Maku: the timer tries again', async ($, on) => {
  let refused = 0
  let taken = 0
  on('command.register', () => ({ value: { command: 'kuma' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('ui.status', () => ({ value: undefined }))
  on('store.get', () => ({ value: undefined, version: 0 }))
  // The pane is not ready for the first two repaints, as right after a reopen.
  on('ui.blit', () => {
    if (refused < 2) {
      refused++
      return { value: { deny: 'nothing of this plugin is mounted there' } }
    }
    taken++
    return { value: {} }
  })
  let ticks = 0
  let release: () => void = () => {}
  const gate = new Promise<void>(r => (release = r))
  on('clock.every', async () => {
    await gate
    ticks++
    return ticks > 60 ? { deny: 'enough' } : { value: undefined }
  })
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const ui = await $.ui.mount(PANE)

  release()
  for (let i = 0; i < 400 && ticks <= 60; i++) await pause()

  expect(refused).toBe(2)
  expect(taken).toBeGreaterThan(10)
  await ui.unmount()
})

test('/kuma off then /kuma on keeps Maku moving, with no fresh drawing of the pane', async ($, on) => {
  // Claude Code reuses the pane's last drawing when it reopens: no render here.
  const blits: number[] = []
  let ticks = 0
  on('command.register', () => ({ value: { command: 'kuma' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('ui.close', () => ({ value: undefined }))
  on('ui.invalidate', () => ({ value: undefined }))
  on('ui.panes', () => ({ value: [] }))
  on('ui.status', () => ({ value: undefined }))
  on('store.get', () => ({ value: undefined, version: 0 }))
  on('ui.blit', () => {
    blits.push(ticks)
    return { value: {} }
  })
  let release: () => void = () => {}
  const gate = new Promise<void>(r => (release = r))
  on('clock.every', async () => {
    await gate
    ticks++
    return ticks > 90 ? { deny: 'enough' } : { value: undefined }
  })
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const ui = await $.ui.mount(PANE)
  release()
  while (ticks < 20) await pause()

  await $.command.run({ command: 'kuma', args: 'off', ...TYPED })
  const offAt = ticks
  while (ticks < offAt + 20) await pause()
  const whileOff = blits.filter(n => n > offAt + 1).length

  await $.command.run({ command: 'kuma', args: 'on', ...TYPED })
  const onAt = ticks
  while (ticks < onAt + 30 && ticks <= 90) await pause()

  expect(whileOff).toBe(0)
  expect(blits.filter(n => n > onAt + 1).length).toBeGreaterThan(10)
  await ui.unmount()
})
