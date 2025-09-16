// @ts-nocheck
// This file runs in Supabase's Deno runtime. Local IDEs may not resolve URL imports or the `Deno` namespace.
// The directive above disables TypeScript checking locally to avoid false alarms. Deployment/build is handled by Supabase.
// Supabase Edge Function: clerk-exchange
// Purpose: Validate Clerk session token, ensure a profile exists, and return a Supabase JWT
// Notes:
// - Configure these environment variables in your Supabase project:
//   SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_JWT_SECRET
// - Grant the function access to call with Authorization: Bearer <Clerk Session Token>
// - This template uses the Service Role to upsert profiles and the JWT secret to mint a short-lived JWT
//   that encodes the Supabase auth subject as the profile.id. Update to your security needs.

// Deno runtime
// Import minimal deps via ESM
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import * as jose from 'https://esm.sh/jose@5.2.2';

interface ClerkUserLike {
  id: string;
  email?: string;
  name?: string;
}

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
// WARNING: This is your project's JWT secret. Set it securely in Supabase env for this function.
const SUPABASE_JWT_SECRET = Deno.env.get('SUPABASE_JWT_SECRET')!;
// Clerk config for JWT verification
const CLERK_JWKS_URL = Deno.env.get('CLERK_JWKS_URL');
const CLERK_ISSUER = Deno.env.get('CLERK_ISSUER'); // e.g. https://able-airedale-15.clerk.accounts.dev

// Simple CORS headers for browser calls
const CORS_HEADERS: HeadersInit = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
};

function validateEnv() {
  const missing: string[] = [];
  if (!SUPABASE_URL) missing.push('SUPABASE_URL');
  if (!SUPABASE_SERVICE_ROLE_KEY) missing.push('SUPABASE_SERVICE_ROLE_KEY');
  if (!SUPABASE_JWT_SECRET) missing.push('SUPABASE_JWT_SECRET');
  if (!CLERK_JWKS_URL) missing.push('CLERK_JWKS_URL');
  // CLERK_ISSUER is optional but recommended; we warn instead of error
  if (missing.length) {
    throw new Error(`Missing required env vars: ${missing.join(', ')}`);
  }
}

const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

async function getClerkUserFromToken(authorization?: string): Promise<ClerkUserLike | null> {
  if (!authorization) return null;
  const token = authorization.replace(/^Bearer\s+/i, '').trim();
  if (!token) return null;
  try {
    // Verify Clerk JWT using remote JWKS
    if (!CLERK_JWKS_URL) throw new Error('Missing CLERK_JWKS_URL env');
    const JWKS = jose.createRemoteJWKSet(new URL(CLERK_JWKS_URL));
    const { payload } = await jose.jwtVerify(token, JWKS, {
      algorithms: ['RS256'],
      issuer: CLERK_ISSUER || undefined,
    });
    const id = (payload.sub as string) || (payload.sid as string) || (payload['user_id'] as string);
    const email = (payload['email'] as string) || (payload['primary_email'] as string) || '';
    const name = (payload['name'] as string) || (payload['full_name'] as string) || '';
    if (!id) return null;
    return { id, email, name };
  } catch (_e) {
    return null;
  }
}

async function ensureTenantAndProfile(clerk: ClerkUserLike) {
  // Try to find profile by user_id
  const { data: existing, error: fetchErr } = await supabaseAdmin
    .from('profiles')
    .select('*')
    .eq('user_id', clerk.id)
    .maybeSingle();
  if (fetchErr) throw fetchErr;
  if (existing) return existing;

  // Create tenant
  const tenantName = clerk.name || clerk.email || 'My Store';
  const { data: tenant, error: tenantErr } = await supabaseAdmin
    .from('tenants')
    .insert({ name: tenantName })
    .select()
    .single();
  if (tenantErr) throw tenantErr;

  // Create profile
  const { data: profile, error: profErr } = await supabaseAdmin
    .from('profiles')
    .insert({
      user_id: clerk.id,
      tenant_id: tenant.id,
      role: 'owner',
      name: clerk.name || 'User',
      email: clerk.email || '',
    })
    .select()
    .single();
  if (profErr) throw profErr;

  return profile;
}

function signSupabaseJwt(subjectProfileId: string, claims: Record<string, unknown> = {}) {
  const alg = 'HS256';
  const key = new TextEncoder().encode(SUPABASE_JWT_SECRET);
  const now = Math.floor(Date.now() / 1000);
  const exp = now + 60 * 60; // 1 hour
  return new jose.SignJWT({ ...claims })
    .setProtectedHeader({ alg })
    .setSubject(subjectProfileId)
    .setIssuedAt(now)
    .setExpirationTime(exp)
    .sign(key);
}

Deno.serve(async (req: Request) => {
  try {
    // Preflight support
    if (req.method === 'OPTIONS') {
      return new Response('ok', { headers: CORS_HEADERS });
    }
    if (req.method !== 'POST') {
      return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } });
    }

    try { validateEnv(); } catch (envErr) {
      return new Response(JSON.stringify({ error: String(envErr) }), { status: 500, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } });
    }

    const clerkUser = await getClerkUserFromToken(req.headers.get('Authorization') || undefined);
    if (!clerkUser) {
      return new Response(JSON.stringify({ error: 'Unauthorized: invalid Clerk token' }), { status: 401, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } });
    }

    const profile = await ensureTenantAndProfile(clerkUser);

    // Sign a Supabase JWT with subject = profiles.id
    const jwt = await signSupabaseJwt(profile.id, {
      tenant_id: profile.tenant_id,
      role: profile.role,
    });

    return new Response(
      JSON.stringify({ access_token: jwt, token_type: 'bearer', expires_in: 3600 }),
      { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
    );
  } catch (e) {
    console.error('clerk-exchange error', e);
    return new Response(JSON.stringify({ error: 'Internal Server Error' }), { status: 500, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } });
  }
});
