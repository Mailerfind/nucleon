export type NucleonLead = {
  id: string
  name: string
  place: string
  email: string
  hasPhone: boolean
  shownAt: number
}

export type NucleonCounts = { prospects: number; emails: number; phones: number }

export type NucleonLive = {
  analysisId: string
  server: string
  isDemo: boolean
  title: string
  source: string
  where: string
  status: string
  isPolling: boolean
  isFinalFetched: boolean
  total: NucleonCounts
  shown: NucleonCounts
  leads: NucleonLead[]
  queue: NucleonLead[]
  seen: string[]
  canList: boolean
  failures: number
  startedAt: number
  freshUntil: number
}

declare module 'claude-code' {
  interface PluginState {
    'nucleon-en-vivo': { live: Shaped<NucleonLive | null> }
  }
}
