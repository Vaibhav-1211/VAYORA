import { useState, useEffect, useRef } from 'react'
import { cn } from '@/lib/utils'
import { Clock, AlertTriangle } from 'lucide-react'

interface CountdownTimerProps {
  expiresAt: string
  onExpire?: () => void
}

export function CountdownTimer({ expiresAt, onExpire }: CountdownTimerProps) {
  const [secondsLeft, setSecondsLeft] = useState<number>(() => {
    const diff = Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000)
    return Math.max(diff, 0)
  })
  const expiredCalled = useRef(false)

  useEffect(() => {
    if (secondsLeft <= 0) {
      if (!expiredCalled.current) {
        expiredCalled.current = true
        onExpire?.()
      }
      return
    }

    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        const next = prev - 1
        if (next <= 0 && !expiredCalled.current) {
          expiredCalled.current = true
          onExpire?.()
        }
        return Math.max(next, 0)
      })
    }, 1000)

    return () => clearInterval(interval)
  }, [expiresAt, onExpire, secondsLeft])

  const minutes = Math.floor(secondsLeft / 60)
  const seconds = secondsLeft % 60
  const display = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
  const isExpired = secondsLeft <= 0
  const isUrgent = secondsLeft < 60
  const isWarning = secondsLeft < 180 && !isUrgent

  if (isExpired) {
    return (
      <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-700 animate-scale-in">
        <AlertTriangle className="w-5 h-5 shrink-0" />
        <div>
          <p className="font-semibold text-sm">Reservation expired</p>
          <p className="text-xs opacity-80">Please go back and select seats again.</p>
        </div>
      </div>
    )
  }

  return (
    <div
      className={cn(
        'flex items-center gap-3 px-4 py-3 rounded-xl border transition-colors',
        isUrgent  && 'bg-red-50 border-red-200 text-red-700 animate-pulse',
        isWarning && 'bg-amber-50 border-amber-200 text-amber-700',
        !isUrgent && !isWarning && 'bg-emerald-50 border-emerald-200 text-emerald-700'
      )}
    >
      <Clock className={cn('w-5 h-5 shrink-0', isUrgent && 'text-red-500', isWarning && 'text-amber-500', !isUrgent && !isWarning && 'text-emerald-500')} />
      <div>
        <p className="text-xs font-medium opacity-70">Time to confirm</p>
        <p className="text-2xl font-bold tabular-nums leading-none">{display}</p>
      </div>
      {isUrgent && (
        <span className="ml-auto text-xs font-semibold bg-red-100 text-red-700 px-2 py-0.5 rounded-full">
          Hurry!
        </span>
      )}
    </div>
  )
}
