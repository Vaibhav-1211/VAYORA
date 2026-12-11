import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { MapPin, Calendar, ChevronRight, Users, Ticket } from 'lucide-react'
import { formatEventDate } from '@/lib/utils'

export interface EventData {
  _id: string
  name: string
  description: string
  category?: string
  city?: string
  price?: number
  dateTime: string
  venue: string
  totalSeats: number
  availableSeats: number
  imageUrl?: string
}

interface EventCardProps {
  event: EventData
}

export function EventCard({ event }: EventCardProps) {
  const navigate = useNavigate()
  const [imgError, setImgError] = useState(false)

  const availabilityBadge = () => {
    if (event.availableSeats === 0) {
      return <Badge variant="danger">Sold Out</Badge>
    }
    if (event.availableSeats <= 10) {
      return <Badge variant="warning">Only {event.availableSeats} left!</Badge>
    }
    return <Badge variant="success">{event.availableSeats} available</Badge>
  }

  return (
    <Card className="group overflow-hidden flex flex-col h-full">
      {/* Event image with fallback placeholder */}
      <div className="relative h-44 overflow-hidden bg-gradient-to-br from-brand-100 to-brand-200 flex items-center justify-center">
        {event.imageUrl && !imgError ? (
          <img
            src={event.imageUrl}
            alt={event.name}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="flex flex-col items-center justify-center text-brand-500/80 select-none">
            <Ticket className="w-10 h-10 mb-1" />
            <span className="text-xs font-medium tracking-wide uppercase">
              {event.category || 'VAYORA Event'}
            </span>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent pointer-events-none" />
        {event.category && event.category !== 'General' && (
          <div className="absolute top-3 left-3">
            <Badge className="bg-white/90 text-brand-700 hover:bg-white border-transparent backdrop-blur-sm">
              {event.category}
            </Badge>
          </div>
        )}
        <div className="absolute top-3 right-3">{availabilityBadge()}</div>
      </div>

      <CardHeader className="pb-2">
        <CardTitle className="group-hover:text-brand-600 transition-colors line-clamp-1">
          {event.name}
        </CardTitle>
        <CardDescription>{event.description}</CardDescription>
      </CardHeader>

      <CardContent className="flex-1 space-y-2">
        <div className="flex items-start gap-2 text-sm text-gray-600">
          <Calendar className="w-4 h-4 mt-0.5 shrink-0 text-brand-500" />
          <span>{formatEventDate(event.dateTime)}</span>
        </div>
        <div className="flex items-start gap-2 text-sm text-gray-600">
          <MapPin className="w-4 h-4 mt-0.5 shrink-0 text-brand-500" />
          <span className="line-clamp-1">{event.venue}</span>
        </div>
        <div className="flex items-center justify-between text-sm text-gray-500 pt-0.5">
          <span className="flex items-center gap-2">
            <Users className="w-4 h-4 shrink-0 text-brand-400" />
            <span>{event.totalSeats} total seats</span>
          </span>
          {typeof event.price === 'number' && (
            <span className="font-bold text-gray-900">
              ₹{event.price.toLocaleString('en-IN')}
            </span>
          )}
        </div>
      </CardContent>

      <CardFooter>
        <Button
          className="w-full gap-1 group/btn"
          onClick={() => navigate(`/events/${event._id}`)}
          disabled={event.availableSeats === 0}
          id={`event-card-btn-${event._id}`}
        >
          {event.availableSeats === 0 ? 'Sold Out' : 'View Seats'}
          {event.availableSeats > 0 && (
            <ChevronRight className="w-4 h-4 group-hover/btn:translate-x-0.5 transition-transform" />
          )}
        </Button>
      </CardFooter>
    </Card>
  )
}
