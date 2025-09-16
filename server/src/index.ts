import 'dotenv/config'
import express, { NextFunction, Request, Response } from 'express'
import cors from 'cors'
import { createClient } from '@supabase/supabase-js'
import { createRemoteJWKSet, jwtVerify } from 'jose'

const app = express()
app.use(cors())
app.use(express.json())

const PORT = Number(process.env.PORT || 5174)
const SUPABASE_URL = process.env.SUPABASE_URL as string
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY as string
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY as string | undefined
const CLERK_ISSUER = process.env.CLERK_ISSUER as string | undefined
const CLERK_JWKS_URL = process.env.CLERK_JWKS_URL as string | undefined

if (!SUPABASE_URL) console.warn('SUPABASE_URL is not set')
if (!SUPABASE_ANON_KEY) console.warn('SUPABASE_ANON_KEY is not set')

const supabase = createClient(SUPABASE_URL || '', SUPABASE_ANON_KEY || '')
const supabaseService = SUPABASE_SERVICE_ROLE_KEY
  ? createClient(SUPABASE_URL || '', SUPABASE_SERVICE_ROLE_KEY)
  : null

// Clerk JWT verification middleware (RS256 via JWKS)
let jwks: ReturnType<typeof createRemoteJWKSet> | null = null
async function verifyClerk(req: Request, res: Response, next: NextFunction) {
  try {
    if (!CLERK_JWKS_URL) return res.status(500).json({ error: 'Server missing CLERK_JWKS_URL' })
    const auth = req.header('authorization') || req.header('Authorization')
    if (!auth) return res.status(401).json({ error: 'Missing Authorization header' })
    const token = auth.replace(/^Bearer\s+/i, '').trim()
    if (!token) return res.status(401).json({ error: 'Invalid Authorization header' })

    if (!jwks) jwks = createRemoteJWKSet(new URL(CLERK_JWKS_URL))
    const { payload } = await jwtVerify(token, jwks, {
      algorithms: ['RS256'],
      issuer: CLERK_ISSUER || undefined,
    })
    ;(req as any).auth = payload
    next()
  } catch (e: any) {
    return res.status(401).json({ error: 'Unauthorized', details: e?.message ?? String(e) })
  }
}

app.get('/health', (_req: Request, res: Response) => {
  res.json({ ok: true, name: 'smallbiz-erp-server' })
})

// Example API route: list first 1 products (if table exists and env set)
app.get('/api/ping-db', async (_req: Request, res: Response) => {
  try {
    if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
      return res.status(500).json({ error: 'Missing SUPABASE_URL or SUPABASE_ANON_KEY' })
    }
    const { data, error } = await supabase.from('products').select('*').limit(1)
    if (error) return res.status(500).json({ error: error.message })
    res.json({ ok: true, sample: data })
  } catch (e: any) {
    res.status(500).json({ error: String(e?.message || e) })
  }
})

// Protected route example: returns verified Clerk JWT claims
app.get('/api/me', verifyClerk, (req: Request, res: Response) => {
  const payload = (req as any).auth || {}
  const { sub, email, name } = payload as Record<string, any>
  res.json({ ok: true, sub, email, name, claims: payload })
})

// Secure endpoint to create/update tenant using Service Role (bypasses RLS)
app.post('/api/tenant/save', verifyClerk, async (req: Request, res: Response) => {
  try {
    if (!supabaseService) return res.status(500).json({ error: 'Server missing SUPABASE_SERVICE_ROLE_KEY' })
    const { name, gst_number, address, phone, tenantId } = req.body as {
      name: string
      gst_number?: string | null
      address?: string | null
      phone?: string | null
      tenantId?: string | null
    }
    if (!name || !name.trim()) return res.status(400).json({ error: 'name is required' })

    // Identify profile via Clerk user id in JWT (sub)
    const payload = (req as any).auth as Record<string, any>
    const clerkUserId = payload?.sub as string
    if (!clerkUserId) return res.status(401).json({ error: 'Invalid Clerk token (no sub)' })

    // Ensure profile exists
    const { data: profile, error: profErr } = await supabaseService
      .from('profiles')
      .select('id, tenant_id, user_id, name, email')
      .eq('user_id', clerkUserId)
      .single()

    if (profErr && profErr.code !== 'PGRST116') {
      return res.status(500).json({ error: 'Failed to load profile', details: profErr.message })
    }

    // Upsert tenant
    let savedTenantId = tenantId || profile?.tenant_id || null
    if (savedTenantId) {
      const { error: upErr } = await supabaseService
        .from('tenants')
        .update({ name, gst_number: gst_number || null, address: address || null, phone: phone || null })
        .eq('id', savedTenantId)
      if (upErr) return res.status(500).json({ error: 'Failed to update tenant', details: upErr.message })
    } else {
      const { data: created, error: insErr } = await supabaseService
        .from('tenants')
        .insert({ name, gst_number: gst_number || null, address: address || null, phone: phone || null })
        .select('id')
        .single()
      if (insErr) return res.status(500).json({ error: 'Failed to create tenant', details: insErr.message })
      savedTenantId = created.id
    }

    // Ensure profile points to this tenant
    if (profile?.id) {
      const { error: updProfErr } = await supabaseService
        .from('profiles')
        .update({ tenant_id: savedTenantId })
        .eq('id', profile.id)
      if (updProfErr) return res.status(500).json({ error: 'Failed to link tenant to profile', details: updProfErr.message })
    } else {
      // Create minimal profile if missing
      const email = (payload?.email_addresses?.[0]?.email_address as string) || payload?.email || ''
      const nameClaim = (payload?.name as string) || (payload?.first_name as string) || 'User'
      const { error: createProfErr } = await supabaseService
        .from('profiles')
        .insert({ user_id: clerkUserId, tenant_id: savedTenantId, role: 'owner', name: nameClaim, email })
      if (createProfErr) return res.status(500).json({ error: 'Failed to create profile', details: createProfErr.message })
    }

    return res.json({ ok: true, tenant_id: savedTenantId })
  } catch (e: any) {
    return res.status(500).json({ error: e?.message || String(e) })
  }
})

app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`)
})
