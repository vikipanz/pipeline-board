import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type { Deal, DealStage, PipelineFilters, PipelineStage, SavedView } from '../types'

const STORAGE_KEY = 'northstar-pipeline-views'
const owners = ['Jordan Davis', 'Maya Chen', 'Alex Morgan', 'Sam Rivera', 'Taylor Kim', 'Riley Brooks']
const companies = [
  'Vertex Labs', 'Linear Systems', 'Brightside Health', 'Meridian Group', 'Orbit Analytics',
  'Northstar AI', 'Paper Trail', 'Common Ground', 'Evergreen Co.', 'Atlas Ventures',
  'Clearwater Finance', 'Monument Digital', 'Horizon Works', 'Goodwell Partners',
  'Daybreak Studio', 'Cobalt Security', 'Juniper & Co.', 'Fieldnotes', 'Sunday Supply',
  'Redwood Robotics', 'Sundial Energy', 'Pinecone Labs', 'Fable Commerce', 'Openhouse',
]
const firstNames = ['Avery', 'Morgan', 'Jamie', 'Casey', 'Rory', 'Quinn', 'Drew', 'Reese', 'Cameron', 'Blair']
const lastNames = ['Parker', 'Foster', 'Brooks', 'Bennett', 'Hayes', 'Sullivan', 'Kim', 'Rivera', 'Chen', 'Patel']
const roles = ['VP of Operations', 'Head of Growth', 'Director of Sales', 'Founder', 'Finance Lead', 'Product Manager']
const sources = ['Website', 'Referral', 'LinkedIn', 'Conference', 'Partner']
const colors = ['#dce9ff', '#e7dcff', '#ffe8d9', '#d9f3eb', '#ffe3e8', '#e6ecf2']
const stageIds: DealStage[] = ['lead', 'qualified', 'proposal', 'negotiation']

export const pipelineStages: PipelineStage[] = [
  { id: 'lead', name: 'Lead in', color: 'violet', description: 'First conversations' },
  { id: 'qualified', name: 'Qualified', color: 'blue', description: 'A clear opportunity' },
  { id: 'proposal', name: 'Proposal', color: 'orange', description: 'Proposal shared' },
  { id: 'negotiation', name: 'Negotiation', color: 'green', description: 'Working through details' },
]

function makeDeal(index: number): Deal {
  const first = firstNames[(index * 7 + 2) % firstNames.length]
  const last = lastNames[(index * 3 + 4) % lastNames.length]
  const contact = `${first} ${last}`
  const stage = stageIds[index % stageIds.length]
  const baseValue = 4800 + ((index * 7919) % 78600)
  const month = String(((index * 5) % 10) + 1).padStart(2, '0')
  const day = String(((index * 11) % 27) + 1).padStart(2, '0')

  return {
    id: `deal-${String(index + 1).padStart(4, '0')}`,
    company: companies[(index * 5 + 2) % companies.length],
    contact,
    title: roles[(index * 3) % roles.length],
    value: Math.round(baseValue / 100) * 100,
    stage,
    owner: owners[(index * 7 + Math.floor(index / 4)) % owners.length],
    closeDate: `2026-${month}-${day}`,
    source: sources[(index * 3 + 1) % sources.length],
    probability: [15, 30, 55, 75][stageIds.indexOf(stage)],
    initials: contact.split(' ').map(part => part[0]).join(''),
    color: colors[index % colors.length],
  }
}

const defaultFilters = (): PipelineFilters => ({ search: '', owner: '', highValue: false })
const defaultViews: SavedView[] = [
  { id: 'all', name: 'All opportunities', tone: 'purple', filters: defaultFilters() },
  { id: 'my-deals', name: 'My deals', tone: 'blue', filters: { ...defaultFilters(), owner: 'Jordan Davis' } },
  { id: 'high-value', name: 'High value · $25k+', tone: 'orange', filters: { ...defaultFilters(), highValue: true } },
]

function readSavedViews(): SavedView[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (!stored) return defaultViews
    const parsed: unknown = JSON.parse(stored)
    if (!Array.isArray(parsed)) throw new Error('Saved views must be an array')
    return [...defaultViews, ...parsed.filter((view: SavedView) => !defaultViews.some(item => item.id === view.id))]
  } catch (error) {
    console.warn('Could not read saved pipeline views; using defaults.', error)
    return defaultViews
  }
}

export const usePipelineStore = defineStore('pipeline', () => {
  const deals = ref<Deal[]>([])
  const stages = pipelineStages
  const filters = ref<PipelineFilters>(defaultFilters())
  const savedViews = ref<SavedView[]>(defaultViews)
  const activeViewId = ref('all')
  const loading = ref(true)
  const errorMessage = ref('')
  const simulateFailures = ref(false)
  const pendingMoves = new Map<string, number>()

  const ownersList = owners
  const filteredDeals = computed(() => {
    const query = filters.value.search.trim().toLowerCase()
    return deals.value.filter(deal => {
      const matchesSearch = !query || [deal.company, deal.contact, deal.owner, deal.title]
        .some(value => value.toLowerCase().includes(query))
      const matchesOwner = !filters.value.owner || deal.owner === filters.value.owner
      const matchesValue = !filters.value.highValue || deal.value >= 25_000
      return matchesSearch && matchesOwner && matchesValue
    })
  })

  async function loadDeals() {
    loading.value = true
    deals.value = Array.from({ length: 600 }, (_, index) => makeDeal(index))
    savedViews.value = readSavedViews()
    loading.value = false
  }

  async function moveDeal(id: string, nextStage: DealStage) {
    const deal = deals.value.find(item => item.id === id)
    if (!deal || deal.stage === nextStage) return { ok: false, error: 'Deal or stage not found.' }

    const previousStage = deal.stage
    const currentRequest = (pendingMoves.get(id) ?? 0) + 1
    pendingMoves.set(id, currentRequest)
    deal.stage = nextStage
    errorMessage.value = ''

    try {
      const response = await fetch('/api/deals/stage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, stage: nextStage, simulateFailure: simulateFailures.value }),
      })
      const result = await response.json() as { error?: string }
      if (!response.ok) throw new Error(result.error || `Request failed (${response.status})`)
      return { ok: true as const }
    } catch (error) {
      if (pendingMoves.get(id) === currentRequest) deal.stage = previousStage
      const message = error instanceof Error ? error.message : 'The server could not save this move.'
      errorMessage.value = message
      return { ok: false as const, error: message }
    } finally {
      if (pendingMoves.get(id) === currentRequest) pendingMoves.delete(id)
    }
  }

  function applyView(view: SavedView) {
    filters.value = { ...view.filters }
    activeViewId.value = view.id
  }

  function deactivateView() {
    activeViewId.value = ''
  }

  function clearFilters() {
    filters.value = defaultFilters()
    activeViewId.value = 'all'
  }

  function saveCurrentView(name: string): boolean {
    const view: SavedView = {
      id: `saved-${Date.now()}`,
      name,
      tone: 'green',
      filters: { ...filters.value },
    }
    savedViews.value = [...savedViews.value, view]
    activeViewId.value = view.id
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(savedViews.value.filter(item => !defaultViews.some(view => view.id === item.id))))
      return true
    } catch (error) {
      console.warn('Could not persist saved pipeline view.', error)
      errorMessage.value = 'View saved for this session, but could not be stored on this device.'
      return false
    }
  }

  return {
    deals, stages, filters, savedViews, activeViewId, loading, errorMessage, simulateFailures,
    owners: ownersList, filteredDeals, visibleDealCount: computed(() => filteredDeals.value.length),
    loadDeals, moveDeal, applyView, deactivateView, clearFilters, saveCurrentView,
  }
})
