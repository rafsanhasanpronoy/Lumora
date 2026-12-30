import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.50.0'

const allowedCategories = new Set(['Wish', 'Dream', 'Gratitude', 'Regret', 'Confession', 'Hope', 'Other'])
const siteUrl = Deno.env.get('SITE_URL')
const siteOrigin = siteUrl ? new URL(siteUrl).origin : null

function reply(body: unknown, status = 200, origin?: string | null) {
  const headers = new Headers({ 'Content-Type': 'application/json', 'Vary': 'Origin' })
  if (origin && siteOrigin && origin === siteOrigin) {
    headers.set('Access-Control-Allow-Origin', siteOrigin)
    headers.set('Access-Control-Allow-Headers', 'authorization, x-client-info, apikey, content-type')
    headers.set('Access-Control-Allow-Methods', 'POST, OPTIONS')
  }
  return new Response(JSON.stringify(body), { status, headers })
}

Deno.serve(async req => {
  const origin = req.headers.get('origin')
  if (!siteOrigin) return reply({ error: 'server_configuration' }, 500)
  if (origin && origin !== siteOrigin) return reply({ error: 'origin_not_allowed' }, 403, null)
  if (req.method === 'OPTIONS') {
    if (origin !== siteOrigin) return reply({ error: 'origin_not_allowed' }, 403, null)
    return new Response('ok', {
      headers: {
        'Access-Control-Allow-Origin': siteOrigin,
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Vary': 'Origin',
      },
    })
  }
  if (req.method !== 'POST') return reply({ error: 'method_not_allowed' }, 405, origin)

  const declaredLength = Number(req.headers.get('content-length') ?? 0)
  if (declaredLength > 8192) return reply({ error: 'payload_too_large' }, 413, origin)
  const raw = await req.text()
  if (new TextEncoder().encode(raw).length > 8192) return reply({ error: 'payload_too_large' }, 413, origin)
  let b: unknown
  try {
    b = JSON.parse(raw || 'null')
  } catch {
    return reply({ error: 'invalid_json' }, 400, origin)
  }
  if (!b || typeof b !== 'object' || Array.isArray(b)) return reply({ error: 'invalid' }, 400, origin)

  const text = (v: unknown, max: number) => typeof v === 'string' && v.length <= max
  if (
    b.website ||
    !text(b.message, 500) || !b.message.trim() ||
    (b.anonymous !== undefined && typeof b.anonymous !== 'boolean') ||
    !text(b.name ?? '', 60) ||
    !text(b.location ?? '', 80) ||
    !text(b.category, 20) || !allowedCategories.has(b.category)
  ) return reply({ error: 'invalid' }, 400, origin)

  const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'unknown'
  const salt = Deno.env.get('IP_SALT')
  const secretKeys = Deno.env.get('SUPABASE_SECRET_KEYS')
  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  if (!salt || !secretKeys || !supabaseUrl) return reply({ error: 'server_configuration' }, 500, origin)

  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + ip))
  let secret: string
  try {
    secret = JSON.parse(secretKeys).default
  } catch {
    return reply({ error: 'server_configuration' }, 500, origin)
  }
  if (!secret) return reply({ error: 'server_configuration' }, 500, origin)

  const db = createClient(supabaseUrl, secret)
  const { data, error } = await db.rpc('submit_message', {
    p_message: b.message,
    p_anon: b.anonymous !== false,
    p_name: b.name ?? '',
    p_category: b.category,
    p_location: b.location ?? '',
    p_style: Number.isInteger(b.style) && b.style >= 0 && b.style < 12 ? b.style : 0,
    p_ip: Array.from(new Uint8Array(digest), x => x.toString(16).padStart(2, '0')).join(''),
  })
  if (!error) return reply({ id: data.id, seed: data.seed }, 200, origin)
  const known = ['rate_limited', 'duplicate'].find(k => error.message.includes(k))
  return reply({ error: known ?? 'server' }, known ? 429 : 500, origin)
})
