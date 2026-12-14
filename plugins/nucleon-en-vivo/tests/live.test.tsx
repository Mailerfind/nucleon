import { expect, mock, test } from 'claude-code/testing'
import type { McpToolResult, On } from 'claude-code'

import { maskEmail, toLead } from '../hooks/register'

const START = 'mcp__plugin_nucleon_mailerfind__mailerfind_analysis_start'

const PANE = {
  plugin: 'nucleon-en-vivo',
  component: 'Pane',
  requestId: 'nucleon-en-vivo',
  props: {
    title: 'Nucleon en vivo',
    isFocused: false,
    bodyColumns: 60,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 40 },
    view: {},
  },
} as const

const json = (value: unknown): McpToolResult => ({
  content: [{ type: 'text', text: JSON.stringify(value) }],
  isError: false,
})

const prospect = (i: number) => ({
  id: `p${i}`,
  name: `Agencia ${i}`,
  address: `Calle Mayor ${i}, 28013 Madrid, España`,
  email: `hola${i}@agencia${i}.es`,
  phone: '+34 600 000 000',
})

// A fake Mailerfind: each analysis_get moves to the next step of the pilot run.
function mailerfind(on: On, steps: { status: string; prospects: number; emails: number; phones: number }[]) {
  let calls = 0
  const seen: string[] = []
  on('mcp.call', (_, e) => {
    seen.push(`${e.server} ${e.tool}`)
    const at = steps[Math.min(calls, steps.length - 1)]!
    if (e.tool === 'mailerfind_analysis_get') {
      calls += 1
      return {
        value: json({
          name: 'Agencias Marketing Digital - Madrid',
          sourceType: 'google_maps',
          selectedItem: { query: 'agencia de marketing digital', locationName: 'Madrid' },
          status: at.status,
          prospectsCount: at.prospects,
          emailsFoundCount: at.emails,
          phoneNumbersFoundCount: at.phones,
        }),
      }
    }
    if (e.tool === 'mailerfind_prospects_list') {
      const done = steps[Math.min(calls - 1, steps.length - 1)]!
      return { value: json({ prospects: Array.from({ length: Math.min(done.prospects, 50) }, (_, i) => prospect(i)) }) }
    }
    return { value: { content: [], isError: true } }
  })
  return seen
}

function engine(on: On, onOpen: () => void = () => {}) {
  on('command.register', () => ({ value: { command: 'nucleon-en-vivo' } }))
  on('ui.open', () => {
    onOpen()
    return { value: { isPlaced: true } }
  })
  on('ui.toast', () => ({ value: undefined }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('tool.call', () => ({ result: {} }))
}

test('emails are masked and rows read from loose shapes', async () => {
  expect(maskEmail('laura@gmail.com')).toBe('la****@gmail.com')
  expect(maskEmail('a@b.es')).toBe('a****@b.es')
  expect(maskEmail('sin-arroba')).toBe('')

  const insta = toLead({ username: 'laura.fit', publicEmail: 'laura@gmail.com', city: 'Valencia' })
  expect(insta?.name).toBe('@laura.fit')
  expect(insta?.email).toBe('la****@gmail.com')
  expect(insta?.place).toBe('Valencia')

  const maps = toLead(prospect(7))
  expect(maps?.name).toBe('Agencia 7')
  expect(maps?.place).toBe('Madrid')
  expect(maps?.hasPhone).toBe(true)
  expect(toLead({})).toBeUndefined()
})

test('the pane waits for a search before showing anything', async ($, on) => {
  engine(on)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(await ui.find({ type: 'Text', text: /Aún no hay ninguna búsqueda/ })).toBeDefined()
  await ui.unmount()
})

test('leads appear live while Mailerfind searches, then it stops', async ($, on) => {
  engine(on)
  const clock = mock.clock(on, { now: 1_000_000 })
  const calls = mailerfind(on, [
    { status: 'RUNNING', prospects: 39, emails: 2, phones: 37 },
    { status: 'RUNNING', prospects: 69, emails: 62, phones: 63 },
    { status: 'COMPLETED', prospects: 313, emails: 255, phones: 293 },
  ])

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.tool.call({ tool: START, analysisId: 'ILCpL6mLUjHeDnFYQYIC' })

  // First poll: 39 businesses found.
  await clock.advance(3000)
  expect(calls).toContain('plugin_nucleon_mailerfind mailerfind_analysis_get')
  expect(calls).toContain('plugin_nucleon_mailerfind mailerfind_prospects_list')
  await clock.advance(4000)

  for (const surface of ['desktop', 'terminal'] as const) {
    const ui = await $.ui.mount({ ...PANE, surface })
    expect(await ui.find({ type: 'Text', text: /Buscando en Google Maps · Madrid/ })).toBeDefined()
    expect(await ui.find({ type: 'Text', text: /^Agencia \d+$/ })).toBeDefined()
    expect(await ui.find({ type: 'Text', text: /^ho\*\*\*\*@agencia\d+\.es$/ })).toBeDefined()
    expect(await ui.find({ type: 'Text', text: /hola\d+@/ })).toBeUndefined()
    await ui.unmount()
  }

  // Next polls: the search finishes, then one last fetch, then the counters settle.
  await clock.advance(3000 * 4)
  await clock.advance(10_000)
  const done = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(await done.find({ type: 'Text', text: 'Búsqueda terminada' })).toBeDefined()
  expect(await done.find({ type: 'Text', text: ' TERMINADO ' })).toBeDefined()
  expect(await done.find({ type: 'Text', text: '313' })).toBeDefined()
  expect(await done.find({ type: 'Text', text: '255' })).toBeDefined()
  expect(await done.findAll({ type: 'Svg' })).toEqual([])
  await done.unmount()
  const text = await $.ui.mount({ ...PANE, surface: 'terminal' })
  expect(await text.find({ type: 'Text', text: '313' })).toBeDefined()
  expect(await text.find({ type: 'Text', text: '255' })).toBeDefined()
  await text.unmount()

  // Finished: no more calls to Mailerfind.
  const before = calls.length
  await clock.advance(30_000)
  expect(calls.length).toBe(before)
})

test('after five failed polls the pane says it cannot reach Mailerfind', async ($, on) => {
  engine(on)
  const clock = mock.clock(on)
  let calls = 0
  on('mcp.call', () => {
    calls += 1
    return { value: { content: [{ type: 'text', text: 'Unauthorized' }], isError: true } }
  })

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.tool.call({ tool: START, analysisId: 'A1' })
  await clock.advance(3000 * 8)

  expect(calls).toBe(5)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(await ui.find({ type: 'Text', text: 'No consigo conectar con Mailerfind' })).toBeDefined()
  await ui.unmount()
})

test('a different tool does not open the pane', async ($, on) => {
  let opened = 0
  engine(on, () => {
    opened += 1
  })
  mock.clock(on)
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.tool.call({ tool: 'mcp__plugin_nucleon_mailerfind__mailerfind_analysis_get', analysisId: 'A1' })
  await $.tool.call({ tool: 'Bash', command: 'ls' })
  expect(opened).toBe(0)
  await $.tool.call({ tool: START, analysisId: 'A1' })
  expect(opened).toBe(1)
})

test('the demo plays a made-up search without calling Mailerfind', async ($, on) => {
  engine(on)
  const clock = mock.clock(on, { now: 5_000 })
  let calls = 0
  on('mcp.call', () => {
    calls += 1
    return { value: { content: [], isError: true } }
  })
  on('command.run', (_, e) => ({ text: e.command }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.command.run({
    command: 'nucleon-en-vivo',
    args: 'demo',
    origin: { kind: 'composer' },
    presentation: { isFullscreen: false, columns: 100 },
  })
  await clock.advance(9_000)

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(await ui.find({ type: 'Text', text: /Modo demostración/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /\*\*\*\*@/ })).toBeDefined()
  await ui.unmount()

  await clock.advance(60_000)
  const done = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(await done.find({ type: 'Text', text: 'Búsqueda terminada' })).toBeDefined()
  expect(await done.find({ type: 'Text', text: '240' })).toBeDefined()
  await done.unmount()
  expect(calls).toBe(0)
})

test('a narrow panel stacks the counters instead of squeezing them', async ($, on) => {
  engine(on)
  const clock = mock.clock(on)
  on('mcp.call', () => ({ value: { content: [], isError: true } }))
  on('command.run', (_, e) => ({ text: e.command }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.command.run({
    command: 'nucleon-en-vivo',
    args: 'demo',
    origin: { kind: 'composer' },
    presentation: { isFullscreen: false, columns: 100 },
  })
  await clock.advance(6_000)
  for (const bodyColumns of [36, 80]) {
    const ui = await $.ui.mount({ ...PANE, surface: 'desktop', props: { ...PANE.props, bodyColumns } })
    const label = await ui.find({ type: 'Text', text: 'Encontrados' })
    expect(label).toBeDefined()
    await ui.unmount()
  }
})
