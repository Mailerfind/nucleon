import { atom, read, update } from 'claude-code'
import type { EngineInterface, McpToolResult, Register, Timer } from 'claude-code'

import type { NucleonCounts, NucleonLead, NucleonLive } from '../types'

const PANE = 'nucleon-en-vivo'
const BLUE = '#3f7bfa'
const NARROW_COLUMNS = 46
const TITLE = 'Nucleon en vivo'
const COMMAND = 'nucleon-en-vivo'
const START_TOOL = '__mailerfind_analysis_start'
const POLL_MS = 3000
const DRIP_MS = 350
const FRESH_MS = 2500
const MAX_ROWS = 40
const MAX_SEEN = 1500
const MAX_FAILURES = 5
const ACTIVE = ['STARTING', 'RUNNING', 'PENDING', 'QUEUED', 'IN_PROGRESS']
const SOURCES: Record<string, string> = {
  google_maps: 'Google Maps',
  instagram: 'Instagram',
  twitter: 'X (Twitter)',
}
const ZERO: NucleonCounts = { prospects: 0, emails: 0, phones: 0 }

// Bump the shape tag whenever NucleonLive's fields change: a reload then declines the old value.
const live = atom({ plugin: 'nucleon-en-vivo', key: 'live' } as const, null, { shape: 'live-2' })

type Json = Record<string, unknown>

const isObject = (v: unknown): v is Json =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

const text = (v: unknown): string =>
  typeof v === 'string' ? v.trim() : typeof v === 'number' ? String(v) : ''

const count = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0)

const thousands = (n: number): string => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')

function firstText(o: Json, keys: readonly string[]): string {
  for (const key of keys) {
    const value = text(o[key])
    if (value) return value
  }
  return ''
}

export function payload(result: McpToolResult): unknown {
  if (result.isError) return undefined
  if (result.structuredContent !== undefined) return result.structuredContent
  for (const block of result.content) {
    if (block.type === 'text' && block.text !== undefined) {
      try {
        return JSON.parse(block.text)
      } catch {
        return undefined
      }
    }
  }
  return undefined
}

export function maskEmail(email: string): string {
  const at = email.indexOf('@')
  if (at < 1) return ''
  return `${email.slice(0, Math.min(2, at))}****${email.slice(at)}`
}

function cityFrom(address: string): string {
  const parts = address.split(',').map(part => part.trim()).filter(Boolean)
  const part = parts.length >= 2 ? parts[parts.length - 2] : parts[0]
  return (part ?? '').replace(/^\d{4,6}\s*/, '')
}

function listOf(data: unknown): unknown[] {
  if (Array.isArray(data)) return data
  if (!isObject(data)) return []
  for (const key of ['prospects', 'items', 'data', 'results', 'rows']) {
    const value = data[key]
    if (Array.isArray(value)) return value
  }
  return []
}

export function toLead(p: unknown): NucleonLead | undefined {
  if (!isObject(p)) return undefined
  const username = text(p.username)
  const name = username ? `@${username}` : firstText(p, ['name', 'title', 'fullName', 'businessName'])
  const id = firstText(p, ['id', 'prospectId', 'placeId']) || username || name
  if (!id || !name) return undefined
  const emails = Array.isArray(p.emails) ? p.emails : []
  const phones = Array.isArray(p.phones) ? p.phones : []
  const address = p.address
  const place =
    firstText(p, ['city', 'locationName', 'location']) ||
    (isObject(address) ? firstText(address, ['city', 'locality']) : cityFrom(text(address)))
  return {
    id,
    name,
    place,
    email: maskEmail(firstText(p, ['email', 'publicEmail', 'businessEmail']) || text(emails[0])),
    hasPhone:
      firstText(p, ['phone', 'phoneNumber', 'publicPhoneNumber', 'contactPhoneNumber']) !== '' ||
      phones.length > 0,
    shownAt: 0,
  }
}

const step = (shown: number, target: number): number =>
  shown >= target ? target : shown + Math.max(1, Math.ceil((target - shown) / 6))

let timers: Timer[] = []
let hasLive = false
let isPolling = false

// The demo plays a made-up search so the pane can be seen without a Mailerfind account.
const DEMO_MS = 45_000
const DEMO_NAMES = [
  'Clínica Dental Sonríe', 'Estudio Pilates Norte', 'Reformas Hogar Plus', 'Asesoría Lumen',
  'Fisioterapia Avanza', 'Academia Idiomas Babel', 'Inmobiliaria Puerta Sol', 'Taller Motor Rápido',
  'Centro Estético Aura', 'Gimnasio Fuerza Viva', 'Óptica Mirada Clara', 'Psicología Equilibrio',
  'Peluquería Tijeras de Oro', 'Abogados Ruiz & Vela', 'Veterinaria Huellas', 'Agencia Viajes Brújula',
  'Panadería La Espiga', 'Floristería Pétalo', 'Escuela de Música Clave', 'Nutrición Vital',
]
const DEMO_CITIES = ['Madrid', 'Barcelona', 'Valencia', 'Sevilla', 'Bilbao', 'Málaga', 'Zaragoza', 'Alicante']

function demoProspect(i: number): Json {
  const name = DEMO_NAMES[i % DEMO_NAMES.length] ?? 'Negocio'
  const slug = name.toLowerCase().normalize('NFD').replace(/[^a-z]/g, '').slice(0, 14)
  return {
    id: `demo-${i}`,
    name: i < DEMO_NAMES.length ? name : `${name} ${Math.floor(i / DEMO_NAMES.length) + 1}`,
    city: DEMO_CITIES[(i * 7) % DEMO_CITIES.length],
    email: i % 5 === 3 ? '' : `${i % 2 === 0 ? 'info' : 'hola'}@${slug}.es`,
    phone: '+34 600 000 000',
  }
}

function demoTotal(elapsed: number): number {
  const t = Math.min(1, Math.max(0, elapsed) / DEMO_MS)
  return Math.round(240 * (1 - Math.pow(1 - t, 2)))
}

async function getAnalysis($: EngineInterface, s: NucleonLive): Promise<unknown> {
  if (s.isDemo) {
    const elapsed = (await $.clock.now()) - s.startedAt
    const prospects = demoTotal(elapsed)
    return {
      name: 'Demostración: negocios locales en España',
      sourceType: 'google_maps',
      selectedItem: { locationName: 'España' },
      status: elapsed >= DEMO_MS ? 'COMPLETED' : 'RUNNING',
      prospectsCount: prospects,
      emailsFoundCount: Math.round(prospects * 0.8),
      phoneNumbersFoundCount: Math.round(prospects * 0.93),
    }
  }
  const got = await $.mcp.call(s.server, 'mailerfind_analysis_get', { analysisId: s.analysisId }).catch(() => undefined)
  return got && payload(got)
}

async function getProspects($: EngineInterface, s: NucleonLive, total: number): Promise<unknown> {
  if (s.isDemo) {
    const from = Math.max(0, total - 50)
    return { prospects: Array.from({ length: total - from }, (_, k) => demoProspect(from + k)) }
  }
  const got = await $.mcp
    .call(s.server, 'mailerfind_prospects_list', { analysisId: s.analysisId, limit: 50 })
    .catch(() => undefined)
  return got && payload(got)
}

async function startLive($: EngineInterface, analysisId: string, server: string, isDemo: boolean): Promise<void> {
  const now = await $.clock.now()
  const started: NucleonLive = {
    analysisId,
    server,
    isDemo,
    title: '',
    source: 'Mailerfind',
    where: '',
    status: 'STARTING',
    isPolling: true,
    isFinalFetched: false,
    total: ZERO,
    shown: ZERO,
    leads: [],
    queue: [],
    seen: [],
    canList: true,
    failures: 0,
    startedAt: now,
    freshUntil: 0,
  }
  await update($, live, () => started)
  hasLive = true
  void $.ui.open({ id: PANE, title: TITLE })
}

async function poll($: EngineInterface): Promise<void> {
  if (!hasLive || isPolling) return
  isPolling = true
  try {
    const s = await read($, live)
    if (!s?.isPolling) return
    const a = await getAnalysis($, s)
    if (!isObject(a)) {
      await update($, live, cur =>
        cur && cur.analysisId === s.analysisId
          ? { ...cur, failures: cur.failures + 1, isPolling: cur.failures + 1 < MAX_FAILURES }
          : cur,
      )
      return
    }
    const status = text(a.status).toUpperCase()
    const isActive = ACTIVE.includes(status)
    const total = {
      prospects: count(a.prospectsCount),
      emails: count(a.emailsFoundCount),
      phones: count(a.phoneNumbersFoundCount),
    }
    const item = isObject(a.selectedItem) ? a.selectedItem : {}
    let found: NucleonLead[] = []
    let canList = s.canList
    if (canList && total.prospects > 0) {
      const data = await getProspects($, s, total.prospects)
      if (data === undefined) canList = false
      else found = listOf(data).map(toLead).filter((l): l is NucleonLead => l !== undefined)
    }
    await update($, live, cur => {
      if (!cur || cur.analysisId !== s.analysisId) return cur
      const seen = new Set(cur.seen)
      const fresh: NucleonLead[] = []
      for (const lead of found) {
        if (seen.has(lead.id)) continue
        seen.add(lead.id)
        fresh.push(lead)
      }
      return {
        ...cur,
        title: text(a.name) || cur.title,
        source: SOURCES[text(a.sourceType)] ?? cur.source,
        where: firstText(item, ['locationName', 'query', 'username', 'keyword', 'hashtag']) || cur.where,
        status,
        total,
        canList,
        queue: [...cur.queue, ...fresh],
        seen: [...cur.seen, ...fresh.map(lead => lead.id)].slice(-MAX_SEEN),
        failures: 0,
        isPolling: isActive || !cur.isFinalFetched,
        isFinalFetched: !isActive,
      }
    })
    if (!isActive && s.isFinalFetched) {
      $.ui.toast(`Búsqueda terminada: ${thousands(total.prospects)} encontrados, ${thousands(total.emails)} con email`)
    }
  } finally {
    isPolling = false
  }
}

async function drip($: EngineInterface): Promise<void> {
  if (!hasLive) return
  const s = await read($, live)
  if (!s) return
  const now = await $.clock.now()
  const isCounting =
    s.shown.prospects !== s.total.prospects ||
    s.shown.emails !== s.total.emails ||
    s.shown.phones !== s.total.phones
  const isFading = s.freshUntil > 0 && now >= s.freshUntil
  if (s.queue.length === 0 && !isCounting && !isFading) {
    if (!s.isPolling && s.freshUntil === 0) hasLive = false
    return
  }
  await update($, live, cur => {
    if (!cur) return cur
    const take = Math.ceil(cur.queue.length / 20)
    const revealed = cur.queue.slice(0, take).map(lead => ({ ...lead, shownAt: now }))
    return {
      ...cur,
      queue: cur.queue.slice(take),
      leads: [...revealed.reverse(), ...cur.leads].slice(0, MAX_ROWS),
      shown: {
        prospects: step(cur.shown.prospects, cur.total.prospects),
        emails: step(cur.shown.emails, cur.total.emails),
        phones: step(cur.shown.phones, cur.total.phones),
      },
      freshUntil: revealed.length > 0 ? now + FRESH_MS : now >= cur.freshUntil ? 0 : cur.freshUntil,
    }
  })
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: COMMAND,
      description: 'Abre el panel de Nucleon con los clientes potenciales en directo',
      argumentHint: '[demo]',
    })
    for (const timer of timers) timer.cancel()
    timers = [
      $.clock.every(POLL_MS, () => {
        void poll($)
      }),
      $.clock.every(DRIP_MS, () => {
        void drip($)
      }),
    ]
    const s = await read($, live)
    if (s?.isPolling || (s && s.queue.length > 0)) {
      hasLive = true
      void $.ui.open({ id: PANE, title: TITLE })
    }
    return next(e)
  })

  on('command.run', { command: COMMAND }, async ($, e) => {
    if (e.args.trim().toLowerCase() === 'demo') {
      await startLive($, `demo-${await $.clock.now()}`, '', true)
      return { text: 'Demostración en marcha: datos de ejemplo, no son clientes reales.' }
    }
    await $.ui.open({ id: PANE, title: TITLE })
    return { text: 'Panel de Nucleon abierto.' }
  }).catch(() => ({ text: 'No he podido abrir el panel de Nucleon.' }))

  on('tool.call', async ($, e, next) => {
    const ran = await next(e)
    const tool = String(e.tool)
    if (!tool.startsWith('mcp__') || !tool.endsWith(START_TOOL)) return ran
    if (ran.deny !== undefined || ran.isError) return ran
    const analysisId = text((e as Record<string, unknown>).analysisId)
    if (!analysisId) return ran
    const server = tool.slice('mcp__'.length, tool.length - START_TOOL.length)
    await startLive($, analysisId, server, false)
    return ran
  }).catch(($, e, next) => next(e))

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Text, Progress } = $.ui.resolve(e)
    const s = await read($, live)
    // A narrow panel gives "Encontrados" the whole width and puts the other two under it.
    const isNarrow = e.props.bodyColumns < NARROW_COLUMNS

    const brand = (
      <Box flexDirection="row" gap={1} alignItems="center">
        <Text color={BLUE} bold>
          ●
        </Text>
        <Text color={BLUE} bold size="caption">
          NUCLEON
        </Text>
        <Text dimColor size="caption">
          by Mailerfind
        </Text>
      </Box>
    )

    if (!s) {
      return (
        <Box flexDirection="column" gap={1}>
          {brand}
          <Box flexDirection="column" borderStyle="round" borderColor={BLUE} paddingX={1}>
            <Text bold>Aún no hay ninguna búsqueda en marcha</Text>
            <Text dimColor wrap="wrap">
              Cuando Nucleon lance la búsqueda de clientes, aquí verás aparecer en directo cada persona o
              negocio que encuentre Mailerfind.
            </Text>
          </Box>
        </Box>
      )
    }

    const now = await $.clock.now()
    const isDone = !s.isPolling && s.queue.length === 0
    const isBroken = !s.isPolling && s.failures >= MAX_FAILURES
    const heading = isBroken
      ? 'No consigo conectar con Mailerfind'
      : isDone
        ? 'Búsqueda terminada'
        : `Buscando en ${s.source}${s.where ? ` · ${s.where}` : ''}`
    const pill = isBroken ? 'SIN CONEXIÓN' : isDone ? 'TERMINADO' : 'EN DIRECTO'
    const pillColor = isBroken ? 'error' : isDone ? 'success' : BLUE

    const stat = (label: string, value: number, isMain: boolean) => (
      <Box
        flexDirection="column"
        flexGrow={1}
        flexShrink={1}
        borderStyle="round"
        borderColor={BLUE}
        backgroundColor={isMain ? BLUE : undefined}
        paddingX={1}
      >
        <Text color={isMain ? 'white' : undefined} dimColor={!isMain} size="caption" wrap="truncate-end">
          {label}
        </Text>
        <Text color={isMain ? 'white' : BLUE} bold size="title" tabular>
          {thousands(value)}
        </Text>
      </Box>
    )

    const column = (label: string, width: string) => (
      <Box width={width}>
        <Text dimColor size="caption" weight="medium">
          {label}
        </Text>
      </Box>
    )

    return (
      <Box flexDirection="column" gap={1}>
        <Box flexDirection="row" justifyContent="space-between" alignItems="center">
          {brand}
          <Text backgroundColor={pillColor} color="white" bold size="caption">
            {` ${pill} `}
          </Text>
        </Box>
        <Box flexDirection="column">
          <Text bold size="heading" wrap="truncate-end">
            {s.title || 'Tu búsqueda de clientes'}
          </Text>
          <Text color={isBroken ? 'error' : isDone ? 'success' : BLUE} wrap="truncate-end">
            {heading}
          </Text>
          {s.isDemo && (
            <Text color="warning" size="caption">
              Modo demostración: datos de ejemplo, no son clientes reales
            </Text>
          )}
        </Box>
        {isNarrow ? (
          <Box flexDirection="column" gap={1}>
            {stat('Encontrados', s.shown.prospects, true)}
            <Box flexDirection="row" gap={1}>
              {stat('Con email', s.shown.emails, false)}
              {stat('Con teléfono', s.shown.phones, false)}
            </Box>
          </Box>
        ) : (
          <Box flexDirection="row" gap={1}>
            {stat('Encontrados', s.shown.prospects, true)}
            {stat('Con email', s.shown.emails, false)}
            {stat('Con teléfono', s.shown.phones, false)}
          </Box>
        )}
        {isDone || isBroken ? (
          <Progress label={isBroken ? 'Detenido' : 'Completado'} value={1} color={isBroken ? 'error' : BLUE} />
        ) : (
          <Progress label="Extrayendo datos de contacto" color={BLUE} />
        )}
        <Box flexDirection="column" borderStyle="round" borderColor={BLUE} paddingX={1}>
          <Box flexDirection="row" paddingX={1}>
            {column('Perfil', '44%')}
            {column('Zona', '22%')}
            {column('Email', '34%')}
          </Box>
          {s.leads.length === 0 && (
            <Box paddingX={1} paddingY={1}>
              <Text dimColor wrap="wrap">
                {!s.canList
                  ? 'Los contadores van en directo. La lista aparecerá cuando Mailerfind la tenga lista.'
                  : isDone
                    ? 'Esta búsqueda no ha encontrado perfiles.'
                    : 'Esperando los primeros resultados…'}
              </Text>
            </Box>
          )}
          {s.leads.map(lead => {
            const isFresh = now - lead.shownAt < FRESH_MS
            return (
              <Box flexDirection="row" paddingX={1}>
                <Box width="44%" flexDirection="row" gap={1}>
                  <Text color={BLUE} dimColor={!isFresh}>
                    {isFresh ? '●' : '·'}
                  </Text>
                  <Text color={isFresh ? BLUE : undefined} bold={isFresh} wrap="truncate-end">
                    {lead.name}
                  </Text>
                </Box>
                <Box width="22%">
                  <Text dimColor wrap="truncate-end">
                    {lead.place}
                  </Text>
                </Box>
                <Box width="34%">
                  <Text color={isFresh ? BLUE : undefined} wrap="truncate-end">
                    {lead.email || (lead.hasPhone ? 'Teléfono' : '')}
                  </Text>
                </Box>
              </Box>
            )
          })}
        </Box>
        <Text dimColor size="caption" wrap="wrap">
          Los emails se muestran ocultos en parte para proteger los datos de cada persona.
        </Text>
      </Box>
    )
  })
}
