export type CurrencyCode = 'USD' | 'EUR' | 'COP'

export interface CurrencyConfig {
  code: CurrencyCode
  label: string
  symbol: string
  rate: number // Multiplicador desde USD
}

export const CURRENCIES: Record<CurrencyCode, CurrencyConfig> = {
  USD: {
    code: 'USD',
    label: 'USD ($)',
    symbol: '$',
    rate: 1
  },
  EUR: {
    code: 'EUR',
    label: 'EUR (€)',
    symbol: '€',
    rate: 0.92
  },
  COP: {
    code: 'COP',
    label: 'COP ($)',
    symbol: '$',
    rate: 4150
  }
}

export function formatPrice(amountInUSD: number, currencyCode: CurrencyCode): string {
  const config = CURRENCIES[currencyCode] || CURRENCIES.USD
  const converted = amountInUSD * config.rate

  if (currencyCode === 'COP') {
    // Redondeo a centenas/miles para formato estándar colombiano
    const rounded = Math.round(converted / 100) * 100
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      maximumFractionDigits: 0
    }).format(rounded)
  }

  if (currencyCode === 'EUR') {
    return new Intl.NumberFormat('es-ES', {
      style: 'currency',
      currency: 'EUR',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(converted)
  }

  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(converted)
}

