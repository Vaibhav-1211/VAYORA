import { useNavigate } from 'react-router-dom'
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { MapPin, Calendar, ChevronRight, Users } from 'lucide-react'
import { formatEventDate } from '@/lib/utils'

export interface EventData {
  _id: string
  name: string
  description: string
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
      {/* Event image */}
      <div className="relative h-44 overflow-hidden bg-gradient-to-br from-brand-100 to-brand-200">
        {event.imageUrl ? (
          <img
            src={event.imageUrl}
            alt={event.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            onError={(e) => {
              const target = e.currentTarget as HTMLImageElement
              target.style.display = 'none'
            }}
          />
        ) : null}
        <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent" />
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
          <span>{event.venue}</span>
        </div>
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <Users className="w-4 h-4 shrink-0 text-brand-400" />
          <span>{event.totalSeats} total seats</span>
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
