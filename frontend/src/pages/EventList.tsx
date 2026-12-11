import { useState, useEffect, useRef, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import axios from 'axios'
import { EventCard, type EventData } from '@/components/EventCard'
import { Skeleton } from '@/components/ui/skeleton'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Ticket, Search, X, Loader2 } from 'lucide-react'
import api from '@/lib/axios'
import { cn, getErrorMessage } from '@/lib/utils'

const CATEGORIES = [
  'All',
  'Music',
  'Comedy',
  'Theatre',
  'Sports',
  'Festival',
  'Workshop',
  'Conference',
  'Family',
  'Food',
] as const

const PAGE_SIZE = 9

interface PaginatedEventsResponse {
  events: EventData[]
  total: number
  page: number
  limit: number
  totalPages: number
  hasMore: boolean
}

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
  const [searchParams, setSearchParams] = useSearchParams()
  const urlSearch = searchParams.get('search') ?? ''
  const urlCategory = searchParams.get('category') ?? 'All'

  const [searchInput, setSearchInput] = useState(urlSearch)
  const [events, setEvents]           = useState<EventData[]>([])
  const [page, setPage]               = useState(1)
  const [total, setTotal]             = useState(0)
  const [hasMore, setHasMore]         = useState(false)
  const [loading, setLoading]         = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError]             = useState('')

  const inputRef = useRef<HTMLInputElement>(null)
  const debounceTimerRef = useRef<number | null>(null)
  const requestIdRef = useRef(0)
  const activeControllerRef = useRef<AbortController | null>(null)

  // Keep local input synced if URL changes via browser back/forward
  useEffect(() => {
    setSearchInput(urlSearch)
  }, [urlSearch])

  const commitQueryParams = (nextSearch: string, nextCategory: string) => {
    const params = new URLSearchParams()
    const trimmed = nextSearch.trim()
    if (trimmed) {
      params.set('search', trimmed)
    }
    if (nextCategory && nextCategory !== 'All') {
      params.set('category', nextCategory)
    }
    setSearchParams(params, { replace: true })
  }

  // Debounce search input -> URL search param
  useEffect(() => {
    if (searchInput.trim() === urlSearch.trim()) {
      return
    }
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current)
    }
    debounceTimerRef.current = window.setTimeout(() => {
      commitQueryParams(searchInput, urlCategory)
    }, 350)

    return () => {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current)
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput])

  const fetchPage = async (targetPage: number, append: boolean, signal: AbortSignal, requestId: number) => {
    try {
      const params: Record<string, string | number> = {
        page: targetPage,
        limit: PAGE_SIZE,
      }
      if (urlSearch.trim()) {
        params.search = urlSearch.trim()
      }
      if (urlCategory && urlCategory !== 'All') {
        params.category = urlCategory
      }

      const { data } = await api.get<PaginatedEventsResponse>('/events', {
        params,
        signal,
      })

      if (requestId === requestIdRef.current) {
        setEvents((prev) => (append ? [...prev, ...data.events] : data.events))
        setPage(data.page)
        setTotal(data.total)
        setHasMore(data.hasMore)
      }
    } catch (err) {
      if (axios.isCancel(err) || (err instanceof Error && err.name === 'CanceledError')) {
        return
      }
      if (requestId === requestIdRef.current) {
        setError(getErrorMessage(err))
      }
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false)
        setLoadingMore(false)
      }
    }
  }

  // Fetch page 1 whenever URL search/category changes, cancelling stale requests
  useEffect(() => {
    activeControllerRef.current?.abort()
    const controller = new AbortController()
    activeControllerRef.current = controller
    const currentRequestId = ++requestIdRef.current

    setLoading(true)
    setLoadingMore(false)
    setError('')
    setPage(1)

    void fetchPage(1, false, controller.signal, currentRequestId)

    return () => {
      controller.abort()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlSearch, urlCategory])

  const handleLoadMore = () => {
    if (loadingMore || !hasMore) return
    activeControllerRef.current?.abort()
    const controller = new AbortController()
    activeControllerRef.current = controller
    const currentRequestId = ++requestIdRef.current

    setLoadingMore(true)
    void fetchPage(page + 1, true, controller.signal, currentRequestId)
  }

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current)
      debounceTimerRef.current = null
    }
    commitQueryParams(searchInput, urlCategory)
  }

  const handleClearSearch = () => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current)
      debounceTimerRef.current = null
    }
    setSearchInput('')
    commitQueryParams('', urlCategory)
    inputRef.current?.focus()
  }

  const handleClearAll = () => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current)
      debounceTimerRef.current = null
    }
    setSearchInput('')
    commitQueryParams('', 'All')
    inputRef.current?.focus()
  }

  const handleSelectCategory = (category: string) => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current)
      debounceTimerRef.current = null
    }
    commitQueryParams(searchInput, category)
  }

  const hasActiveFilters = Boolean(urlSearch.trim()) || (urlCategory !== '' && urlCategory !== 'All')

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

      {/* Search bar */}
      <div className="mb-5 max-w-md mx-auto">
        <form onSubmit={handleSearchSubmit} className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
          <input
            ref={inputRef}
            id="event-search"
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search events…"
            aria-label="Search events"
            className="w-full pl-10 pr-16 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent bg-white shadow-sm"
          />
          <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
            {loading && searchInput.trim() && (
              <Loader2 className="w-4 h-4 text-brand-500 animate-spin" aria-label="Searching" />
            )}
            {searchInput && (
              <button
                type="button"
                id="event-search-clear"
                onClick={handleClearSearch}
                aria-label="Clear search"
                className="p-0.5 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Category filter chips */}
      <div className="mb-8 flex flex-wrap items-center justify-center gap-2" role="group" aria-label="Filter by category">
        {CATEGORIES.map((category) => {
          const isActive = urlCategory.toLowerCase() === category.toLowerCase()
          return (
            <button
              key={category}
              type="button"
              onClick={() => handleSelectCategory(category)}
              className={cn(
                'px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-150',
                isActive
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'bg-white text-gray-600 border border-gray-200 hover:border-brand-300 hover:text-brand-700'
              )}
              aria-pressed={isActive}
            >
              {category}
            </button>
          )
        })}
      </div>

      {/* Error */}
      {error && (
        <Alert variant="destructive" className="mb-6 max-w-lg mx-auto">
          <AlertTitle>Failed to load events</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Results count summary */}
      {!loading && !error && events.length > 0 && (
        <div className="mb-4 flex items-center justify-between text-xs sm:text-sm text-gray-500">
          <span>
            Showing <span className="font-semibold text-gray-700">{events.length}</span> of{' '}
            <span className="font-semibold text-gray-700">{total}</span> upcoming event{total !== 1 ? 's' : ''}
            {urlCategory !== 'All' ? ` in ${urlCategory}` : ''}
            {urlSearch.trim() ? ` matching "${urlSearch.trim()}"` : ''}
          </span>
        </div>
      )}

      {/* Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading
          ? Array.from({ length: 6 }).map((_, i) => <EventCardSkeleton key={i} />)
          : events.length === 0 && !error
          ? (
            <div className="col-span-full text-center py-20">
              <Ticket className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              {hasActiveFilters ? (
                <>
                  <h2 className="text-xl font-semibold text-gray-600">
                    {urlSearch.trim()
                      ? `No events found for '${urlSearch.trim()}'`
                      : `No events found in ${urlCategory}`}
                  </h2>
                  <p className="text-gray-400 text-sm mt-1 mb-4">
                    Try a different keyword, city, venue, or category.
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleClearAll}
                    id="clear-search-btn"
                  >
                    Clear search
                  </Button>
                </>
              ) : (
                <>
                  <h2 className="text-xl font-semibold text-gray-400">No events yet</h2>
                  <p className="text-gray-400 text-sm mt-1">Check back soon — new events are added regularly.</p>
                </>
              )}
            </div>
          )
          : events.map((event) => (
            <div key={event._id} className="animate-fade-in-up">
              <EventCard event={event} />
            </div>
          ))
        }
      </div>

      {/* Load more pagination */}
      {!loading && hasMore && (
        <div className="mt-10 flex flex-col items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={handleLoadMore}
            disabled={loadingMore}
            id="load-more-events-btn"
            className="min-w-[200px] gap-2 border-brand-200 text-brand-700 hover:bg-brand-50 hover:border-brand-300"
          >
            {loadingMore && <Loader2 className="w-4 h-4 animate-spin" />}
            {loadingMore ? 'Loading more…' : `Load more events (${total - events.length} remaining)`}
          </Button>
        </div>
      )}
    </main>
  )
}
