import { useState, useEffect } from 'react'
import type { Item } from '../types'
import { searchItems } from '../services/mockApi'
import { useDebounce } from './useDebounce'

export interface UseSearchReturn {
  query: string
  setQuery: (q: string) => void
  results: Item[]
  isLoading: boolean
  error: string | null
}

export function useSearch(): UseSearchReturn {
  // Lazy-init query state from URL search params
  const [query, setQuery] = useState(() => {
    return new URLSearchParams(window.location.search).get('q') ?? ''
  })
  const [results, setResults] = useState<Item[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // 1. Debounced search
  const debouncedQuery = useDebounce(query, 300)

  // URL Persistence syncing (optimized: runs only when debouncedQuery changes)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (debouncedQuery) {
      params.set('q', debouncedQuery)
    } else {
      params.delete('q')
    }
    
    // Use replaceState to avoid spamming the browser history
    const newUrl = `${window.location.pathname}${params.toString() ? '?' + params.toString() : ''}`
    window.history.replaceState({}, '', newUrl)
  }, [debouncedQuery])

  // 2. Async search & 3. Stale-response prevention
  useEffect(() => {
    let isCancelled = false

    const performSearch = async () => {
      setIsLoading(true)
      setError(null)

      try {
        const data = await searchItems(debouncedQuery)
        
        if (!isCancelled) {
          setResults(data)
        }
      } catch (err: any) {
        if (!isCancelled) {
          setError(err.message || 'An error occurred during search')
          setResults([])
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false)
        }
      }
    }

    performSearch()

    // 4. Cleanup on unmount / re-render
    return () => {
      isCancelled = true
    }
  }, [debouncedQuery])

  return { query, setQuery, results, isLoading, error }
}
