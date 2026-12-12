const pesoFormatter = new Intl.NumberFormat('en-PH', {
  style: 'currency',
  currency: 'PHP',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

export function formatPHP(value) {
  if (value === null || value === undefined || value === '') {
    return 'N/A'
  }

  const amount = Number(value)
  return Number.isFinite(amount) ? pesoFormatter.format(amount) : 'N/A'
}
