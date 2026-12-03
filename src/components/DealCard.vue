<script setup lang="ts">
import { ref } from 'vue'
import { dealFields, formatField } from '../data/dealSchema'
import type { Deal } from '../types'

const props = defineProps<{ deal: Deal }>()
const detailsOpen = ref(false)
const detailFields = dealFields.filter(field => !field.onCard)

function startDrag(event: DragEvent) {
  event.dataTransfer?.setData('text/plain', props.deal.id)
  if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move'
}
</script>

<template>
  <article class="deal-card" :class="{ 'details-open': detailsOpen }" draggable="true"
    @dragstart="startDrag">
    <div class="deal-card-top">
      <div class="company-mark" :style="{ backgroundColor: deal.color }">{{ deal.company.slice(0, 1) }}</div>
      <div class="company-copy">
        <h3>{{ deal.company }}</h3>
        <span>{{ deal.source }} <span class="source-separator">·</span> {{ deal.probability }}% likely</span>
      </div>
      <button class="card-menu" :aria-label="`Show fields for ${deal.company}`" :aria-expanded="detailsOpen" @click.stop="detailsOpen = !detailsOpen">···</button>
    </div>

    <div class="deal-value-row">
      <strong>{{ formatField(deal.value, 'currency') }}</strong>
      <span class="close-date"><span>◷</span> {{ formatField(deal.closeDate, 'date') }}</span>
    </div>

    <div class="card-divider"></div>
    <div class="deal-card-bottom">
      <div class="contact" :title="`${deal.contact}, ${deal.title}`">
        <div class="contact-avatar" :style="{ backgroundColor: deal.color }">{{ deal.initials }}</div>
        <div><strong>{{ deal.contact }}</strong><span>{{ deal.title }}</span></div>
      </div>
      <div class="owner-avatar" :title="`Owner: ${deal.owner}`">{{ deal.owner.split(' ').map(part => part[0]).join('') }}</div>
    </div>
    <div v-if="detailsOpen" class="card-details">
      <div v-for="field in detailFields" :key="field.key" class="detail-field">
        <span>{{ field.label }}</span><strong>{{ formatField(deal[field.key], field.format) }}</strong>
      </div>
    </div>
  </article>
</template>
