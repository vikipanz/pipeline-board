<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { storeToRefs } from 'pinia'
import { pipelineStages, usePipelineStore } from './stores/pipeline'
import type { DealStage, SavedView } from './types'
import PipelineColumn from './components/PipelineColumn.vue'

const store = usePipelineStore()
const { deals, filters, savedViews, activeViewId, loading, errorMessage, visibleDealCount } =
  storeToRefs(store)
const stages = pipelineStages

const saveViewOpen = ref(false)
const viewName = ref('')
const toastMessage = ref('')
const toastKind = ref<'success' | 'error'>('success')
let toastTimer: ReturnType<typeof setTimeout> | undefined

const matchingDeals = computed(() => store.filteredDeals)
const totals = computed(() => ({
  value: matchingDeals.value.reduce((sum, deal) => sum + deal.value, 0),
  count: matchingDeals.value.length,
}))

onMounted(() => store.loadDeals())

function showToast(message: string, kind: 'success' | 'error' = 'success') {
  toastMessage.value = message
  toastKind.value = kind
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (toastMessage.value = ''), 3600)
}

async function moveDeal(dealId: string, stage: DealStage) {
  const deal = deals.value.find(item => item.id === dealId)
  if (!deal) {
    showToast('That deal is no longer available.', 'error')
    return
  }
  const result = await store.moveDeal(deal.id, stage)
  showToast(
    result.ok ? `${deal.company} moved to ${stage}` : `Move failed — ${result.error}`,
    result.ok ? 'success' : 'error',
  )
}

function selectView(view: SavedView) {
  store.applyView(view)
}

function saveView() {
  const name = viewName.value.trim()
  if (!name) return
  const persisted = store.saveCurrentView(name)
  viewName.value = ''
  saveViewOpen.value = false
  showToast(persisted ? 'View saved' : 'View saved for this session, but not on this device.', persisted ? 'success' : 'error')
}

function clearFilters() {
  store.clearFilters()
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
    notation: value >= 1_000_000 ? 'compact' : 'standard',
  }).format(value)
}
</script>

<template>
  <div class="app-shell">
    <aside class="sidebar">
      <a class="brand" href="#" aria-label="Northstar home">
        <span class="brand-mark"><span></span><span></span><span></span></span>
        <span>northstar<span class="brand-dot">.</span></span>
      </a>

      <div class="workspace-switcher">
        <div class="workspace-avatar">A</div>
        <div class="workspace-copy"><strong>Acme Studio</strong><span>Free workspace</span></div>
        <span class="chevron">⌄</span>
      </div>

      <div class="nav-section-label">WORKSPACE</div>
      <nav class="main-nav" aria-label="Main navigation">
        <a href="#" class="nav-link"><span class="nav-icon">⌂</span>Home</a>
        <a href="#" class="nav-link active"><span class="nav-icon">▦</span>Pipeline<span class="nav-count">4</span></a>
        <a href="#" class="nav-link"><span class="nav-icon">♧</span>Contacts</a>
        <a href="#" class="nav-link"><span class="nav-icon">▤</span>Activities<span class="nav-badge"></span></a>
        <a href="#" class="nav-link"><span class="nav-icon">▥</span>Reports</a>
      </nav>

      <div class="nav-section-label views-label">SAVED VIEWS <button aria-label="Create saved view" @click="saveViewOpen = true">+</button></div>
      <nav class="saved-nav" aria-label="Saved views">
        <button
          v-for="view in savedViews"
          :key="view.id"
          class="saved-link"
          :class="{ selected: activeViewId === view.id }"
          @click="selectView(view)"
        >
          <span class="view-dot" :class="view.tone"></span>{{ view.name }}
        </button>
      </nav>

      <div class="sidebar-bottom">
        <button class="nav-link"><span class="nav-icon">⚙</span>Settings</button>
        <div class="profile">
          <div class="profile-avatar">JD</div>
          <div class="profile-copy"><strong>Jordan Davis</strong><span>Sales manager</span></div>
          <span class="chevron">···</span>
        </div>
      </div>
    </aside>

    <main class="main-content">
      <header class="topbar">
        <div class="breadcrumbs"><span>Workspace</span><span class="crumb-slash">/</span><strong>Pipeline</strong></div>
        <div class="topbar-actions">
          <button class="icon-button help-button" aria-label="Help">?</button>
          <button class="icon-button notification-button" aria-label="Notifications">♧<span></span></button>
          <div class="topbar-avatar">JD</div>
        </div>
      </header>

      <section class="page-content">
        <div class="page-heading">
          <div>
            <div class="eyebrow"><span class="eyebrow-dot"></span>SALES WORKSPACE</div>
            <h1>Pipeline</h1>
            <p class="page-subtitle">A clear view of every opportunity, from first hello to signed.</p>
          </div>
          <div class="heading-actions">
            <button class="secondary-button" @click="saveViewOpen = true"><span class="button-plus">＋</span> Save view</button>
            <button class="primary-button" @click="showToast('New deal form is ready to connect to your CRM')"><span>＋</span> New deal</button>
          </div>
        </div>

        <section class="metrics-row" aria-label="Pipeline summary">
          <div class="metric-card">
            <div class="metric-label">PIPELINE VALUE <span class="metric-icon purple">↗</span></div>
            <div class="metric-main">{{ formatCurrency(totals.value) }} <span class="metric-change">+12.8%</span></div>
            <div class="metric-foot">vs. previous quarter</div>
          </div>
          <div class="metric-card">
            <div class="metric-label">OPEN DEALS <span class="metric-icon blue">◫</span></div>
            <div class="metric-main">{{ totals.count }} <span class="metric-unit">deals</span></div>
            <div class="metric-foot">Across {{ stages.length }} active stages</div>
          </div>
          <div class="metric-card">
            <div class="metric-label">AVG. DEAL SIZE <span class="metric-icon orange">⌁</span></div>
            <div class="metric-main">{{ formatCurrency(totals.count ? totals.value / totals.count : 0) }}</div>
            <div class="metric-foot">+4.2% from last month</div>
          </div>
          <div class="metric-card win-rate-card">
            <div class="metric-label">WIN RATE <span class="metric-icon green">◉</span></div>
            <div class="metric-main">32.4% <span class="metric-change">+2.4%</span></div>
            <div class="metric-foot">Last 90 days <span class="mini-sparkline">▁▃▂▅▄▆▅▇</span></div>
          </div>
        </section>

        <section class="board-panel">
          <div class="board-toolbar">
            <div class="board-toolbar-left">
              <div class="board-tabs">
                <button class="board-tab active">Board <span class="tab-count">{{ visibleDealCount }}</span></button>
                <button class="board-tab" @click="showToast('List view is coming soon')">List</button>
              </div>
              <span class="toolbar-divider"></span>
              <button class="period-button">Last 90 days <span>⌄</span></button>
            </div>
            <div class="board-toolbar-right">
              <label class="search-box">
                <span class="search-icon">⌕</span>
                <input v-model="filters.search" type="search" placeholder="Search deals..." aria-label="Search deals" @input="store.deactivateView()" />
                <kbd>⌘ K</kbd>
              </label>
              <label class="filter-select">
                <span class="filter-symbol">☷</span>
                <select v-model="filters.owner" aria-label="Filter by owner" @change="store.deactivateView()">
                  <option value="">All owners</option>
                  <option v-for="owner in store.owners" :key="owner" :value="owner">{{ owner }}</option>
                </select>
              </label>
              <button class="filter-button" :class="{ 'filter-on': filters.highValue }" @click="filters.highValue = !filters.highValue; store.deactivateView()">
                <span>▽</span> Filters
                <span v-if="filters.highValue" class="filter-count">1</span>
              </button>
              <label class="simulate-toggle" title="Force the API to reject moves for rollback testing">
                <input v-model="store.simulateFailures" type="checkbox" />
                <span>Test rollback</span>
              </label>
              <button class="more-button" aria-label="More options" @click="showToast('Board settings')">···</button>
            </div>
          </div>

          <div class="filter-summary" v-if="filters.search || filters.owner || filters.highValue">
            <span>Showing {{ visibleDealCount }} matching deals</span>
            <button @click="clearFilters">Clear filters <span>×</span></button>
          </div>

          <div class="board-scroll">
            <div class="board-columns">
              <PipelineColumn
                v-for="stage in stages"
                :key="stage.id"
                :stage="stage"
                :deals="matchingDeals.filter(deal => deal.stage === stage.id)"
                :loading="loading"
                @move="moveDeal"
                @notify="showToast($event, 'error')"
              />
            </div>
          </div>
          <footer class="board-footer">
            <span><span class="footer-live-dot"></span> All changes saved</span>
            <span>Showing {{ Math.min(visibleDealCount, 600) }} of {{ visibleDealCount }} deals <span class="footer-separator">·</span> Updated just now</span>
          </footer>
        </section>
      </section>
    </main>

    <Transition name="toast">
      <div v-if="toastMessage" class="toast-message" :class="toastKind" role="status">
        <span class="toast-symbol">{{ toastKind === 'success' ? '✓' : '!' }}</span>{{ toastMessage }}
        <button aria-label="Dismiss notification" @click="toastMessage = ''">×</button>
      </div>
    </Transition>

    <div v-if="saveViewOpen" class="modal-backdrop" @click.self="saveViewOpen = false">
      <form class="save-view-modal" @submit.prevent="saveView">
        <button type="button" class="modal-close" aria-label="Close" @click="saveViewOpen = false">×</button>
        <div class="modal-icon">▤</div>
        <h2>Save this view</h2>
        <p>Keep your current search and filters handy for next time.</p>
        <label for="view-name">View name</label>
        <input id="view-name" v-model="viewName" autofocus placeholder="e.g. Enterprise deals" maxlength="32" />
        <div class="modal-actions">
          <button type="button" class="secondary-button" @click="saveViewOpen = false">Cancel</button>
          <button type="submit" class="primary-button" :disabled="!viewName.trim()">Save view</button>
        </div>
      </form>
    </div>
    <div v-if="errorMessage" class="sr-only" role="alert">{{ errorMessage }}</div>
  </div>
</template>
