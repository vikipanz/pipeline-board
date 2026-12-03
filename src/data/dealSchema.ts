import type { Deal, DealField } from '../types'

export const dealFields: DealField[] = [
  { key: 'company', label: 'Company', format: 'text', onCard: true },
  { key: 'contact', label: 'Primary contact', format: 'text', onCard: true },
  { key: 'title', label: 'Contact role', format: 'text' },
  { key: 'value', label: 'Deal value', format: 'currency', onCard: true },
  { key: 'owner', label: 'Deal owner', format: 'text', onCard: true },
  { key: 'closeDate', label: 'Expected close', format: 'date', onCard: true },
  { key: 'source', label: 'Lead source', format: 'text' },
  { key: 'probability', label: 'Win probability', format: 'percent' },
]

export function formatField(value: Deal[keyof Deal], format: DealField['format']): string {
  if (format === 'currency' && typeof value === 'number') {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(value)
  }
  if (format === 'date' && typeof value === 'string') {
    return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(new Date(value))
  }
  if (format === 'percent' && typeof value === 'number') return `${value}%`
  return String(value)
}
