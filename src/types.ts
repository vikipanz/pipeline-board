export type DealStage = 'lead' | 'qualified' | 'proposal' | 'negotiation'

export interface PipelineStage {
  id: DealStage
  name: string
  color: string
  description: string
}

export interface Deal {
  id: string
  company: string
  contact: string
  title: string
  value: number
  stage: DealStage
  owner: string
  closeDate: string
  source: string
  probability: number
  initials: string
  color: string
}

export interface DealField {
  key: keyof Deal
  label: string
  format: 'currency' | 'date' | 'text' | 'percent'
  onCard?: boolean
}

export interface PipelineFilters {
  search: string
  owner: string
  highValue: boolean
}

export interface SavedView {
  id: string
  name: string
  tone: string
  filters: PipelineFilters
}
