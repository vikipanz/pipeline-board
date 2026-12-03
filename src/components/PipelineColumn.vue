<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import type { Deal, DealStage, PipelineStage } from '../types'
import DealCard from './DealCard.vue'

const props = defineProps<{
  stage: PipelineStage
  deals: Deal[]
  loading: boolean
}>()
const emit = defineEmits<{
  move: [dealId: string, stage: DealStage]
  notify: [message: string]
}>()

const listElement = ref<HTMLElement | null>(null)
const scrollTop = ref(0)
const viewportHeight = ref(620)
const cardSize = 193
const overscan = 3
const dragOver = ref(false)

const startIndex = computed(() => Math.max(0, Math.floor(scrollTop.value / cardSize) - overscan))
const endIndex = computed(() => Math.min(
  props.deals.length,
  Math.ceil((scrollTop.value + viewportHeight.value) / cardSize) + overscan,
))
const visibleDeals = computed(() => props.deals.slice(startIndex.value, endIndex.value))
const listHeight = computed(() => props.deals.length * cardSize)

function updateViewport() {
  if (!listElement.value) return
  scrollTop.value = listElement.value.scrollTop
  viewportHeight.value = listElement.value.clientHeight
}

function onDrop(event: DragEvent) {
  dragOver.value = false
  const dealId = event.dataTransfer?.getData('text/plain')
  if (!dealId) {
    emit('notify', 'Could not read the dragged deal. Please try again.')
    return
  }
  if (props.deals.some(item => item.id === dealId)) {
    emit('notify', 'That deal is already in this stage.')
    return
  }
  emit('move', dealId, props.stage.id)
}

const countLabel = computed(() => props.deals.length.toLocaleString())

watch(() => props.deals.length, () => {
  if (listElement.value) updateViewport()
})

onMounted(() => updateViewport())
</script>

<template>
  <section class="pipeline-column" :class="[`stage-${stage.color}`, { 'column-drag-over': dragOver }]"
    @dragover.prevent="dragOver = true"
    @dragleave="dragOver = false"
    @drop.prevent="onDrop">
    <header class="column-header">
      <div class="column-title-row">
        <span class="stage-indicator"></span>
        <h2>{{ stage.name }}</h2>
        <span class="column-count">{{ countLabel }}</span>
        <button class="column-menu" :aria-label="`${stage.name} options`">···</button>
      </div>
      <div class="column-subtitle">{{ stage.description }} <span class="column-total">{{ new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 1 }).format(deals.reduce((sum, deal) => sum + deal.value, 0)) }}</span></div>
      <div class="column-progress"><span :style="{ width: `${Math.min(100, deals.length / 2)}%` }"></span></div>
    </header>

    <div ref="listElement" class="virtual-list" @scroll.passive="updateViewport">
      <div v-if="loading" class="loading-state">Loading your pipeline…</div>
      <div v-else-if="deals.length === 0" class="empty-column">
        <span>↘</span><strong>No matching deals</strong><small>Try adjusting your filters</small>
      </div>
      <div v-else class="virtual-spacer" :style="{ height: `${listHeight}px` }">
        <DealCard
          v-for="(deal, index) in visibleDeals"
          :key="deal.id"
          :deal="deal"
          :style="{ transform: `translateY(${(startIndex + index) * cardSize}px)` }"
        />
      </div>
    </div>
  </section>
</template>
