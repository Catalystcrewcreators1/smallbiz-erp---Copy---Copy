import { supabase } from '@/lib/api/supabase';

/**
 * Upload an invoice PDF to Supabase Storage and return a signed URL.
 * Ensure a public bucket named "invoices" exists in Supabase Storage.
 */
export async function uploadInvoicePDF(
  tenantId: string,
  invoiceId: string,
  blob: Blob,
  fileNameOrExpires?: string | number,
  maybeExpires?: number
): Promise<string> {
  // Support old signature (expires only) and new (filename, expires)
  let fileName: string | undefined
  let expiresInSeconds: number = 60 * 60 * 24 * 7
  if (typeof fileNameOrExpires === 'string') {
    fileName = fileNameOrExpires
    if (typeof maybeExpires === 'number') expiresInSeconds = maybeExpires
  } else if (typeof fileNameOrExpires === 'number') {
    expiresInSeconds = fileNameOrExpires
  }

  const safeFileName = fileName || `${invoiceId}.pdf`
  const path = `${tenantId}/${safeFileName}`;

  // Upload (upsert to allow overwrite for retries)
  const { error: uploadError } = await supabase
    .storage
    .from('invoices')
    .upload(path, blob, { contentType: 'application/pdf', upsert: true, cacheControl: '3600' });

  if (uploadError) throw uploadError;

  // Create signed URL
  const { data: signed, error: signedErr } = await supabase
    .storage
    .from('invoices')
    .createSignedUrl(path, expiresInSeconds);

  if (signedErr || !signed) throw (signedErr || new Error('Failed to create signed URL'));

  return signed.signedUrl;
}

/**
 * Upload a tenant logo to Supabase Storage and return a public URL.
 * Create a public bucket named "logos" in Supabase Storage (Public: true).
 */
export async function uploadTenantLogo(
  tenantId: string,
  file: File
): Promise<string> {
  const ext = file.name.split('.').pop()?.toLowerCase() || 'png'
  const path = `${tenantId}/logo.${ext}`

  const { error: uploadError } = await supabase
    .storage
    .from('logos')
    .upload(path, file, { upsert: true, cacheControl: '3600', contentType: file.type || 'image/png' })
  if (uploadError) throw uploadError

  const { data } = supabase
    .storage
    .from('logos')
    .getPublicUrl(path)
  if (!data?.publicUrl) throw new Error('Failed to obtain public URL for logo')
  try { localStorage.setItem(`logo_url_${tenantId}`, data.publicUrl) } catch {}
  return data.publicUrl
}

/**
 * Get public URL for a tenant logo if it exists (png/jpg/svg preferred order).
 */
export function getTenantLogoUrl(tenantId: string): string | null {
  try {
    const cached = localStorage.getItem(`logo_url_${tenantId}`)
    if (cached) return cached
  } catch {}
  // Fallback guess (png)
  return supabase.storage.from('logos').getPublicUrl(`${tenantId}/logo.png`).data.publicUrl || null
}

/**
 * Async detector: list files in tenant folder and return the public URL for logo.* if present.
 */
export async function getTenantLogoUrlAsync(tenantId: string): Promise<string | null> {
  const { data: files, error } = await supabase.storage.from('logos').list(tenantId, { limit: 20 })
  if (error) return null
  const match = (files || []).find(f => /^logo\.(png|jpg|jpeg|webp|svg)$/i.test(f.name))
  if (!match) return null
  const { data } = supabase.storage.from('logos').getPublicUrl(`${tenantId}/${match.name}`)
  if (data?.publicUrl) {
    try { localStorage.setItem(`logo_url_${tenantId}`, data.publicUrl) } catch {}
    return data.publicUrl
  }
  return null
}

/**
 * Create a signed URL for an existing invoice PDF in Storage.
 */
export async function getInvoiceSignedUrl(
  tenantId: string,
  invoiceId: string,
  expiresInSeconds: number = 60 * 60 * 24 // 24 hours
): Promise<string> {
  const path = `${tenantId}/${invoiceId}.pdf`;
  const { data, error } = await supabase.storage.from('invoices').createSignedUrl(path, expiresInSeconds);
  if (error || !data) throw (error || new Error('Failed to create signed URL'));
  return data.signedUrl;
}
