import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** Safely extract an API error message from an axios error or unknown error */
export function getErrorMessage(error: unknown): string {
  if (error && typeof error === 'object') {
    // Axios error shape
    const axiosErr = error as { response?: { data?: { message?: string } }; message?: string }
    if (axiosErr.response?.data?.message) {
      return axiosErr.response.data.message
    }
    if (axiosErr.message) {
      return axiosErr.message
    }
  }
  return 'An unexpected error occurred. Please try again.'
}

/** Format a Date object to "Sat, 21 Jun 2025 · 7:00 PM" */
export function formatEventDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return d.toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).replace(',', ',').replace(' at ', ' · ')
}
