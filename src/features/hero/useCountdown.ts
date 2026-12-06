import { useEffect, useState } from 'react'

export interface Countdown {
  days: number
  hours: number
  minutes: number
  seconds: number
  done: boolean
}

const SECOND = 1000

/** Cuenta atrás hasta `endsAt` (ISO). Se alinea al cambio de segundo del reloj. */
export function useCountdown(endsAt: string): Countdown {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    let timer: number
    const tick = () => {
      setNow(Date.now())
      timer = window.setTimeout(tick, SECOND - (Date.now() % SECOND))
    }
    timer = window.setTimeout(tick, SECOND - (Date.now() % SECOND))
    return () => window.clearTimeout(timer)
  }, [])

  const remaining = Math.max(0, Date.parse(endsAt) - now)
  const total = Math.floor(remaining / SECOND)
  return {
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
    done: remaining === 0
  }
}
