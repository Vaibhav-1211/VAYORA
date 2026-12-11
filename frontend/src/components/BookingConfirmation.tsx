import { CheckCircle2, Ticket } from 'lucide-react'

interface BookingConfirmationProps {
  seatNumbers: string[]
  eventName: string
  pricePerSeat?: number
  totalPrice?: number
}

export function BookingConfirmation({
  seatNumbers,
  eventName,
  pricePerSeat,
  totalPrice,
}: BookingConfirmationProps) {
  return (
    <div className="flex flex-col items-center text-center p-6 rounded-2xl bg-gradient-to-b from-brand-50 to-white border border-brand-100">
      <div className="w-16 h-16 rounded-full gradient-brand flex items-center justify-center mb-4 shadow-lg">
        <CheckCircle2 className="w-8 h-8 text-white" />
      </div>
      <h2 className="text-2xl font-bold text-gray-900 mb-1">Booking Confirmed!</h2>
      <p className="text-gray-500 text-sm mb-4">{eventName}</p>

      <div className="w-full border-t border-dashed border-brand-200 my-4" />

      <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-3">
        Your Seats
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        {seatNumbers.map((seat) => (
          <div
            key={seat}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-600 text-white text-sm font-semibold shadow-sm"
          >
            <Ticket className="w-3.5 h-3.5" />
            {seat}
          </div>
        ))}
      </div>

      {typeof totalPrice === 'number' && totalPrice > 0 && (
        <div className="w-full border-t border-dashed border-brand-200 mt-5 pt-4 flex items-center justify-between text-sm">
          <span className="text-gray-500">
            Total Paid
            {typeof pricePerSeat === 'number' && pricePerSeat > 0
              ? ` (₹${pricePerSeat.toLocaleString('en-IN')} × ${seatNumbers.length})`
              : ''}
          </span>
          <span className="text-lg font-bold text-gray-900" id="booking-total-price">
            ₹{totalPrice.toLocaleString('en-IN')}
          </span>
        </div>
      )}
    </div>
  )
}
