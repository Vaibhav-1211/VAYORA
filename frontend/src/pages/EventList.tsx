import { useState, useEffect } from 'react'
import { EventCard, type EventData } from '@/components/EventCard'
import { Skeleton } from '@/components/ui/skeleton'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Ticket, Search } from 'lucide-react'
import api from '@/lib/axios'
import { getErrorMessage } from '@/lib/utils'

function EventCardSkeleton() {
  return (
    <div className="rounded-xl border border-gray-100 bg-white overflow-hidden shadow-sm">
      <Skeleton className="h-44 w-full" />
      <div className="p-6 space-y-3">
        <Skeleton className="h-6 w-3/4" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
        <div className="space-y-2 pt-2">
          <Skeleton className="h-3.5 w-2/3" />
          <Skeleton className="h-3.5 w-1/2" />
        </div>
      </div>
      <div className="px-6 pb-6">
        <Skeleton className="h-10 w-full rounded-lg" />
      </div>
    </div>
  )
}

export default function EventList() {
  const [events, setEvents]   = useState<EventData[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState('')

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const { data } = await api.get<EventData[]>('/events')
        setEvents(data)
      } catch (err) {
        setError(getErrorMessage(err))
      } finally {
        setLoading(false)
      }
    }
    void fetchEvents()
  }, [])

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Hero section */}
      <div className="mb-10 text-center animate-fade-in-up">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-brand-100 text-brand-700 text-sm font-medium mb-4">
          <Ticket className="w-4 h-4" />
          Upcoming Events
        </div>
        <h1 className="text-4xl sm:text-5xl font-extrabold text-gray-900 mb-3 leading-tight">
          Find your next{' '}
          <span className="text-brand-600">unforgettable</span> experience
        </h1>
        <p className="text-gray-500 text-lg max-w-xl mx-auto">
          Browse events, pick your seats, and lock in your spot — all in minutes.
        </p>
      </div>

      {/* Search bar (decorative — could be wired up later) */}
      <div className="mb-8 max-w-md mx-auto">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            id="event-search"
            type="text"
            placeholder="Search events…"
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent bg-white shadow-sm"
            disabled
          />
        </div>
      </div>

      {/* Error */}
      {error && (
        <Alert variant="destructive" className="mb-6 max-w-lg mx-auto">
          <AlertTitle>Failed to load events</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading
          ? Array.from({ length: 3 }).map((_, i) => <EventCardSkeleton key={i} />)
          : events.length === 0 && !error
          ? (
            <div className="col-span-full text-center py-20">
              <Ticket className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <h2 className="text-xl font-semibold text-gray-400">No events yet</h2>
              <p className="text-gray-400 text-sm mt-1">Check back soon — new events are added regularly.</p>
            </div>
          )
          : events.map((event) => (
            <div key={event._id} className="animate-fade-in-up">
              <EventCard event={event} />
            </div>
          ))
        }
      </div>
    </main>
  )
}
