import { useState, useEffect, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { SeatGrid, type SeatData } from '@/components/SeatGrid'
import { CountdownTimer } from '@/components/CountdownTimer'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { MapPin, Calendar, ArrowLeft, Ticket, CheckCircle2, RotateCcw } from 'lucide-react'
import api from '@/lib/axios'
import { formatEventDate, getErrorMessage } from '@/lib/utils'
import { useToast } from '@/components/ui/toast'

type PageState = 'SELECTING' | 'RESERVED' | 'BOOKED'

interface EventDetail {
  _id: string
  name: string
  description: string
  category?: string
  city?: string
  price?: number
  dateTime: string
  venue: string
  totalSeats: number
  imageUrl?: string
  seats: SeatData[]
}

interface ReservationResponse {
  reservationId: string
  expiresAt: string
  seatNumbers: string[]
  pricePerSeat?: number
  totalPrice?: number
}

function SeatGridSkeleton() {
  return (
    <div className="space-y-2">
      {Array.from({ length: 5 }).map((_, row) => (
        <div key={row} className="flex gap-1.5">
          <Skeleton className="w-5 h-10 shrink-0" />
          {Array.from({ length: 10 }).map((_, col) => (
            <Skeleton key={col} className="w-10 h-10 rounded-md" />
          ))}
        </div>
      ))}
    </div>
  )
}

export default function EventDetail() {
  const { id }    = useParams<{ id: string }>()
  const navigate  = useNavigate()
  const { toast } = useToast()

  const [event, setEvent]               = useState<EventDetail | null>(null)
  const [loading, setLoading]           = useState(true)
  const [fetchError, setFetchError]     = useState('')
  const [pageState, setPageState]       = useState<PageState>('SELECTING')
  const [selectedSeats, setSelectedSeats] = useState<string[]>([])
  const [reservationId, setReservationId] = useState<string | null>(null)
  const [expiresAt, setExpiresAt]       = useState<string>('')
  const [reservedTotal, setReservedTotal] = useState<number | null>(null)
  const [reserving, setReserving]       = useState(false)
  const [confirming, setConfirming]     = useState(false)
  const [reserveError, setReserveError] = useState('')
  const [confirmError, setConfirmError] = useState('')
  const [isExpired, setIsExpired]       = useState(false)

  useEffect(() => {
    if (!id) return
    const fetch = async () => {
      try {
        const { data } = await api.get<EventDetail>(`/events/${id}`)
        setEvent(data)
      } catch (err) {
        setFetchError(getErrorMessage(err))
      } finally {
        setLoading(false)
      }
    }
    void fetch()
  }, [id])

  const handleToggleSeat = useCallback((seatNumber: string) => {
    setSelectedSeats((prev) =>
      prev.includes(seatNumber)
        ? prev.filter((s) => s !== seatNumber)
        : [...prev, seatNumber]
    )
  }, [])

  const handleReserve = async () => {
    if (selectedSeats.length === 0) {
      toast({ title: 'No seats selected', description: 'Please select at least one seat.', variant: 'destructive' })
      return
    }
    setReserveError('')
    setReserving(true)
    try {
      const { data } = await api.post<ReservationResponse>('/reserve', {
        eventId: id,
        seatNumbers: selectedSeats,
      })
      setReservationId(data.reservationId)
      setExpiresAt(data.expiresAt)
      setReservedTotal(typeof data.totalPrice === 'number' ? data.totalPrice : null)
      setPageState('RESERVED')
      toast({ title: 'Seats reserved!', description: `You have 10 minutes to confirm your booking.`, variant: 'success' })
    } catch (err) {
      const msg = getErrorMessage(err)
      setReserveError(msg)
      toast({ title: 'Reservation failed', description: msg, variant: 'destructive' })
      // Refresh seat data to reflect current availability
      try {
        const { data } = await api.get<EventDetail>(`/events/${id}`)
        setEvent(data)
        setSelectedSeats([])
      } catch { /* ignore refresh error */ }
    } finally {
      setReserving(false)
    }
  }

  const handleConfirmBooking = async () => {
    setConfirmError('')
    setConfirming(true)
    try {
      const { data } = await api.post<{
        bookingId?: string
        message: string
        seatNumbers: string[]
        eventId: string
        pricePerSeat?: number
        totalPrice?: number
      }>(
        '/bookings',
        { reservationId }
      )
      navigate('/booking-success', {
        state: {
          seatNumbers: data.seatNumbers,
          eventName: event?.name ?? 'Event',
          eventId: data.eventId,
          pricePerSeat: data.pricePerSeat,
          totalPrice: data.totalPrice,
        },
      })
    } catch (err) {
      const msg = getErrorMessage(err)
      setConfirmError(msg)
      toast({ title: 'Booking failed', description: msg, variant: 'destructive' })
      if (msg.toLowerCase().includes('expired')) {
        setIsExpired(true)
      }
    } finally {
      setConfirming(false)
    }
  }

  const cancelReservation = async () => {
    if (reservationId) {
      try {
        await api.delete(`/reserve/${reservationId}`)
      } catch (err) {
        // If the DELETE fails (e.g. already cleaned up by TTL), the cleanup
        // utility will free the seats on the next page load — fail silently.
        console.error('Cancel reservation failed silently', err)
      }
    }
    // Always reset local state regardless of API success
    setReservationId(null)
    setSelectedSeats([])
    setPageState('SELECTING')
    setExpiresAt('')
    setReservedTotal(null)
    setIsExpired(false)
    setReserveError('')
    setConfirmError('')
    // Refresh seat grid to reflect the newly released seats
    if (id) {
      api.get<EventDetail>(`/events/${id}`)
        .then(({ data }) => setEvent(data))
        .catch(() => { /* ignore */ })
    }
  }

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full rounded-xl" />
        <Skeleton className="h-6 w-64" />
        <SeatGridSkeleton />
      </div>
    )
  }

  if (fetchError || !event) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <Alert variant="destructive">
          <AlertTitle>Failed to load event</AlertTitle>
          <AlertDescription>{fetchError || 'Event not found.'}</AlertDescription>
        </Alert>
        <Button variant="outline" className="mt-4 gap-2" onClick={() => navigate('/')}>
          <ArrowLeft className="w-4 h-4" /> Back to Events
        </Button>
      </div>
    )
  }

  const availableCount = event.seats.filter((s) => s.status === 'available').length

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in-up">
      {/* Back link */}
      <button
        onClick={() => navigate('/')}
        className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-brand-600 transition-colors mb-6 group"
        id="event-detail-back-btn"
      >
        <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
        All Events
      </button>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Left: Event info + seat grid */}
        <div className="lg:col-span-2 space-y-6 min-w-0">
          {/* Event hero image */}
          {event.imageUrl && (
            <div className="h-56 rounded-2xl overflow-hidden bg-brand-100">
              <img
                src={event.imageUrl}
                alt={event.name}
                className="w-full h-full object-cover"
                onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none' }}
              />
            </div>
          )}

          <div>
            <h1 className="text-3xl font-extrabold text-gray-900 mb-2">{event.name}</h1>
            <p className="text-gray-500 text-sm mb-4">{event.description}</p>
            <div className="flex flex-wrap gap-4 text-sm text-gray-600 mb-4">
              <span className="flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-brand-500" />
                {formatEventDate(event.dateTime)}
              </span>
              <span className="flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-brand-500" />
                {event.venue}
              </span>
              <Badge variant={availableCount === 0 ? 'danger' : availableCount <= 10 ? 'warning' : 'success'}>
                {availableCount === 0 ? 'Sold Out' : `${availableCount} seats available`}
              </Badge>
              {typeof event.price === 'number' && (
                <span className="font-semibold text-gray-900">
                  ₹{event.price.toLocaleString('en-IN')} / seat
                </span>
              )}
            </div>
          </div>

          {/* Seat Grid */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
            <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
              <Ticket className="w-5 h-5 text-brand-600" />
              {pageState === 'SELECTING' ? 'Choose Your Seats' : 'Your Reserved Seats'}
            </h2>

            {reserveError && (
              <Alert variant="destructive" className="mb-4">
                <AlertTitle>Reservation failed</AlertTitle>
                <AlertDescription>{reserveError}</AlertDescription>
              </Alert>
            )}

            <SeatGrid
              seats={event.seats}
              selectedSeats={selectedSeats}
              onToggle={handleToggleSeat}
              disabled={pageState !== 'SELECTING'}
            />
          </div>
        </div>

        {/* Right: Action panel */}
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 sticky top-24">
            {pageState === 'SELECTING' && (
              <div className="space-y-4">
                <h3 className="font-bold text-gray-900">Your Selection</h3>
                {selectedSeats.length === 0 ? (
                  <p className="text-sm text-gray-400">Click available seats on the grid to select them.</p>
                ) : (
                  <>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedSeats.map((s) => (
                        <span
                          key={s}
                          className="px-2.5 py-1 rounded-lg bg-brand-100 text-brand-700 text-xs font-semibold"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                    {typeof event.price === 'number' && (
                      <div className="pt-3 border-t border-gray-100 space-y-1">
                        <div className="flex items-center justify-between text-xs text-gray-500">
                          <span>
                            ₹{event.price.toLocaleString('en-IN')} × {selectedSeats.length} seat
                            {selectedSeats.length !== 1 ? 's' : ''}
                          </span>
                          <span>₹{(event.price * selectedSeats.length).toLocaleString('en-IN')}</span>
                        </div>
                        <div className="flex items-center justify-between text-sm font-bold text-gray-900">
                          <span>Total</span>
                          <span id="selection-total-price">
                            ₹{(event.price * selectedSeats.length).toLocaleString('en-IN')}
                          </span>
                        </div>
                      </div>
                    )}
                  </>
                )}
                <Button
                  className="w-full gap-2 h-11"
                  onClick={handleReserve}
                  disabled={reserving || selectedSeats.length === 0}
                  id="reserve-seats-btn"
                >
                  {reserving ? (
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <Ticket className="w-4 h-4" />
                  )}
                  {reserving ? 'Reserving…' : `Reserve ${selectedSeats.length > 0 ? `${selectedSeats.length} ` : ''}Seat${selectedSeats.length !== 1 ? 's' : ''}`}
                </Button>
              </div>
            )}

            {pageState === 'RESERVED' && (
              <div className="space-y-4">
                <h3 className="font-bold text-gray-900">Confirm Your Booking</h3>

                <CountdownTimer
                  expiresAt={expiresAt}
                  onExpire={cancelReservation}
                />

                <div>
                  <p className="text-xs text-gray-400 font-medium uppercase tracking-wide mb-2">Reserved Seats</p>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedSeats.map((s) => (
                      <span key={s} className="px-2.5 py-1 rounded-lg bg-brand-100 text-brand-700 text-xs font-semibold">{s}</span>
                    ))}
                  </div>
                </div>

                {typeof event.price === 'number' && (
                  <div className="pt-3 border-t border-gray-100 flex items-center justify-between text-sm font-bold text-gray-900">
                    <span>Total Amount</span>
                    <span id="reserved-total-price">
                      ₹{(reservedTotal ?? event.price * selectedSeats.length).toLocaleString('en-IN')}
                    </span>
                  </div>
                )}

                {confirmError && (
                  <Alert variant="destructive">
                    <AlertDescription>{confirmError}</AlertDescription>
                  </Alert>
                )}

                {isExpired ? (
                  <Button
                    variant="outline"
                    className="w-full gap-2"
                    onClick={cancelReservation}
                    id="start-over-btn"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Start Over
                  </Button>
                ) : (
                  <>
                    <Button
                      className="w-full gap-2 h-11"
                      onClick={handleConfirmBooking}
                      disabled={confirming || isExpired}
                      id="confirm-booking-btn"
                    >
                      {confirming ? (
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4" />
                      )}
                      {confirming ? 'Confirming…' : 'Confirm Booking'}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="w-full text-gray-400"
                      onClick={cancelReservation}
                    >
                      Cancel &amp; start over
                    </Button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  )
}
