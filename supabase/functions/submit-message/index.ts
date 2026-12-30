import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.50.0'
const cors = {
  'Access-Control-Allow-Origin': Deno.env.get('SITE_URL') ?? '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: cors })
Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return reply({ error: 'method' }, 405)
  const b = await req.json().catch(() => null)
  const text = (v: unknown, max: number) => typeof v === 'string' && v.length <= max
  if (!b || b.website || !text(b.message, 500) || !b.message.trim() || !text(b.name, 60) || !text(b.location, 80) || !text(b.category, 20))
    return reply({ error: 'invalid' }, 400)
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'unknown'
  const salt = Deno.env.get('IP_SALT')
  if (!salt) return reply({ error: 'server' }, 500)
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + ip))
  const db = createClient(Deno.env.get('SUPABASE_URL')!, JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS')!)['default'])
  const { data, error } = await db.rpc('submit_message', {
    p_message: b.message, p_anon: b.anonymous !== false, p_name: b.name, p_category: b.category, p_location: b.location, p_style: Number.isInteger(b.style) && b.style >= 0 && b.style < 12 ? b.style : 0,
    p_ip: Array.from(new Uint8Array(digest), x => x.toString(16).padStart(2, '0')).join(''),
  })
  if (!error) return reply({ id: data.id, seed: data.seed })
  const known = ['rate_limited', 'duplicate'].find(k => error.message.includes(k))
  return reply({ error: known ?? 'server' }, known ? 429 : 500)
})