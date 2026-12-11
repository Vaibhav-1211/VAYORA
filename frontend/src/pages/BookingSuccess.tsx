import { useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { BookingConfirmation } from '@/components/BookingConfirmation'
import { Ticket, ArrowLeft } from 'lucide-react'

interface LocationState {
  seatNumbers: string[]
  eventName: string
  eventId: string
  pricePerSeat?: number
  totalPrice?: number
}

// Confetti particle colors
const COLORS = ['#7c3aed', '#a78bfa', '#fbbf24', '#34d399', '#f472b6', '#60a5fa']

function createConfettiPiece(container: HTMLElement) {
  const piece = document.createElement('div')
  piece.className = 'confetti-piece'
  piece.style.left = `${Math.random() * 100}vw`
  piece.style.width = `${Math.random() * 10 + 6}px`
  piece.style.height = `${Math.random() * 10 + 6}px`
  piece.style.backgroundColor = COLORS[Math.floor(Math.random() * COLORS.length)]
  piece.style.borderRadius = Math.random() > 0.5 ? '50%' : '2px'
  piece.style.animationDuration = `${Math.random() * 2 + 2}s`
  piece.style.animationDelay = `${Math.random() * 1.5}s`
  container.appendChild(piece)
  piece.addEventListener('animationend', () => piece.remove())
}

export default function BookingSuccess() {
  const location = useLocation()
  const navigate  = useNavigate()
  const confettiRef = useRef<HTMLDivElement>(null)
  const state = location.state as LocationState | null

  useEffect(() => {
    if (!confettiRef.current) return
    const container = confettiRef.current
    // Launch 80 confetti pieces in waves
    for (let i = 0; i < 80; i++) {
      setTimeout(() => createConfettiPiece(container), i * 30)
    }
  }, [])

  // If navigated directly without state, redirect home
  if (!state?.seatNumbers) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 text-center px-4">
        <Ticket className="w-12 h-12 text-brand-400" />
        <h1 className="text-2xl font-bold text-gray-700">No booking found</h1>
        <p className="text-gray-400">You don't have an active booking to display.</p>
        <Button onClick={() => navigate('/')} className="gap-2">
          <ArrowLeft className="w-4 h-4" /> Browse Events
        </Button>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-brand-50 to-white relative overflow-hidden">
      {/* Confetti container */}
      <div ref={confettiRef} className="fixed inset-0 pointer-events-none z-50" aria-hidden />

      <div className="max-w-lg mx-auto px-4 py-16 animate-scale-in">
        {/* Big success icon */}
        <div className="flex justify-center mb-8">
          <div className="relative">
            <div className="w-24 h-24 rounded-full gradient-brand flex items-center justify-center shadow-2xl shadow-brand-300">
              <Ticket className="w-12 h-12 text-white" />
            </div>
            {/* Pulsing ring */}
            <div className="absolute inset-0 rounded-full gradient-brand opacity-20 animate-ping" />
          </div>
        </div>

        <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 text-center mb-2">
          You're all set! 🎉
        </h1>
        <p className="text-gray-500 text-center mb-8">
          Your tickets have been confirmed. See you at the show!
        </p>

        <BookingConfirmation
          seatNumbers={state.seatNumbers}
          eventName={state.eventName}
          pricePerSeat={state.pricePerSeat}
          totalPrice={state.totalPrice}
        />

        <div className="mt-8 flex flex-col sm:flex-row gap-3">
          <Button
            className="flex-1 gap-2"
            onClick={() => navigate('/')}
            id="browse-more-events-btn"
          >
            <ArrowLeft className="w-4 h-4" />
            Browse More Events
          </Button>
        </div>

        {/* Decorative blobs */}
        <div className="fixed -top-20 -left-20 w-64 h-64 bg-brand-200 rounded-full opacity-20 blur-3xl pointer-events-none" />
        <div className="fixed -bottom-20 -right-20 w-64 h-64 bg-purple-300 rounded-full opacity-20 blur-3xl pointer-events-none" />
      </div>
    </div>
  )
}
