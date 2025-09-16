import { useMemo } from 'react'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { useAuth } from '@/contexts/AuthContext'

/**
 * Returns a Supabase client scoped with the current user's session.
 * Uses the standard Supabase client with the current user's session.
 */
export function useScopedSupabaseClient() {
  const { user } = useAuth()

  const baseUrl = (import.meta as any).env.VITE_SUPABASE_URL as string
  const anonKey = (import.meta as any).env.VITE_SUPABASE_ANON_KEY as string

  const client: SupabaseClient | null = useMemo(() => {
    if (!baseUrl || !anonKey) return null
    return createClient(baseUrl, anonKey)
  }, [baseUrl, anonKey])

  return { 
    client, 
    loading: false, 
    error: null,
    isSignedIn: !!user
  }
}
