import { cn } from '@/lib/utils'

export type SeatStatus = 'available' | 'reserved' | 'booked'

export interface SeatData {
  _id: string
  seatNumber: string
  status: SeatStatus
}

interface SeatGridProps {
  seats: SeatData[]
  selectedSeats: string[]
  onToggle: (seatNumber: string) => void
  disabled?: boolean
}

export function SeatGrid({ seats, selectedSeats, onToggle, disabled = false }: SeatGridProps) {
  const getSeatStyle = (seat: SeatData) => {
    const isSelected = selectedSeats.includes(seat.seatNumber)

    if (isSelected) {
      return 'bg-brand-600 text-white border-brand-700 shadow-md scale-105'
    }

    switch (seat.status) {
      case 'available':
        return 'bg-white border-gray-200 text-gray-700 hover:border-brand-400 hover:bg-brand-50 cursor-pointer active:scale-95'
      case 'reserved':
        return 'bg-amber-100 border-amber-300 text-amber-700 cursor-not-allowed opacity-80'
      case 'booked':
        return 'bg-red-100 border-red-300 text-red-700 cursor-not-allowed opacity-80'
      default:
        return 'bg-gray-100 border-gray-200 cursor-not-allowed'
    }
  }

  const handleClick = (seat: SeatData) => {
    if (disabled) return
    if (seat.status !== 'available') return
    onToggle(seat.seatNumber)
  }

  // Sort seats: A1, A2, ..., E10
  const sortedSeats = [...seats].sort((a, b) => {
    const rowA = a.seatNumber[0]
    const colA = parseInt(a.seatNumber.slice(1))
    const rowB = b.seatNumber[0]
    const colB = parseInt(b.seatNumber.slice(1))
    if (rowA !== rowB) return rowA.localeCompare(rowB)
    return colA - colB
  })

  // Group seats by row letter
  const rows = sortedSeats.reduce<Record<string, SeatData[]>>((acc, seat) => {
    const row = seat.seatNumber[0]
    if (!acc[row]) acc[row] = []
    acc[row].push(seat)
    return acc
  }, {})

  return (
    <div className="w-full">
      {/* Stage indicator */}
      <div className="mb-6 flex flex-col items-center gap-1">
        <div className="w-3/4 h-3 rounded-t-lg gradient-brand opacity-70" />
        <p className="text-xs font-medium text-gray-400 tracking-widest uppercase">Stage / Screen</p>
      </div>

      {/* Seat grid — scrolls horizontally on small screens */}
      <div className="overflow-x-auto pb-2">
        <div className="inline-block min-w-max mx-auto">
          {Object.entries(rows).map(([rowLetter, rowSeats]) => (
            <div key={rowLetter} className="flex items-center gap-1.5 mb-1.5">
              <span className="w-5 text-center text-xs font-semibold text-gray-400 shrink-0">
                {rowLetter}
              </span>
              <div className="flex gap-1.5">
                {rowSeats.map((seat) => (
                  <button
                    key={seat._id}
                    id={`seat-${seat.seatNumber}`}
                    onClick={() => handleClick(seat)}
                    disabled={seat.status !== 'available' || disabled}
                    title={`Seat ${seat.seatNumber} — ${seat.status}`}
                    className={cn(
                      'w-10 h-10 rounded-md border-2 text-xs font-semibold transition-all duration-150 select-none',
                      getSeatStyle(seat)
                    )}
                    aria-label={`Seat ${seat.seatNumber}, ${seat.status}${selectedSeats.includes(seat.seatNumber) ? ', selected' : ''}`}
                    aria-pressed={selectedSeats.includes(seat.seatNumber)}
                  >
                    {seat.seatNumber}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Legend */}
      <div className="mt-5 flex flex-wrap items-center justify-center gap-4 text-xs text-gray-600">
        <LegendItem color="bg-white border-gray-300" label="Available" />
        <LegendItem color="bg-brand-600" label="Selected" textColor="text-white" />
        <LegendItem color="bg-amber-100 border-amber-300" label="Reserved" />
        <LegendItem color="bg-red-100 border-red-300" label="Booked" />
      </div>
    </div>
  )
}

function LegendItem({
  color,
  label,
  textColor = 'text-transparent',
}: {
  color: string
  label: string
  textColor?: string
}) {
  return (
    <div className="flex items-center gap-1.5">
      <div className={cn('w-5 h-5 rounded border-2', color, textColor)} />
      <span>{label}</span>
    </div>
  )
}
