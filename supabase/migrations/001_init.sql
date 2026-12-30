create table public.messages (
  id uuid primary key default gen_random_uuid(),
  message text not null check (char_length(btrim(message)) between 1 and 500),
  is_anonymous boolean not null default true,
  display_name text check (char_length(display_name) <= 60),
  category text not null check (category in ('Wish','Dream','Gratitude','Regret','Confession','Hope','Other')),
  location text check (char_length(location) <= 80),
  created_at timestamptz not null default now(),
  check (not is_anonymous or display_name is null)
);
create index on public.messages (created_at desc);
-- public-safe: no link back to messages, so deleting a message keeps the total
create table public.lanterns (
  id uuid primary key default gen_random_uuid(),
  seed int not null,
  created_at timestamptz not null default now()
);
create table public.rate_limits (ip_hash text, msg_hash text, created_at timestamptz default now());
create index on public.rate_limits (created_at);

alter table public.messages enable row level security;
alter table public.lanterns enable row level security;
alter table public.rate_limits enable row level security;
revoke all on public.messages, public.lanterns, public.rate_limits from anon, authenticated;
grant select, delete on public.messages to authenticated;
grant select on public.lanterns to anon, authenticated;

create function public.is_admin() returns boolean language sql stable as
$$ select coalesce(auth.jwt()->'app_metadata'->>'role','') = 'admin' $$;
create policy admin_read on public.messages for select to authenticated using (public.is_admin());
create policy admin_delete on public.messages for delete to authenticated using (public.is_admin());
create policy public_lanterns on public.lanterns for select to anon, authenticated using (true);
-- visitors may receive on the private 'sky' topic; with no insert policy they cannot send
create policy sky_receive on realtime.messages for select to anon, authenticated using (realtime.topic() = 'sky');

create function public.submit_message(p_message text, p_anon boolean, p_name text, p_category text, p_location text, p_ip text)
returns public.lanterns language plpgsql security definer set search_path = '' as $$
declare l public.lanterns; h text := md5(btrim(p_message));
begin
  perform pg_advisory_xact_lock(727274);
  delete from public.rate_limits where created_at < now() - interval '10 minutes';
  if (select count(*) from public.rate_limits where ip_hash = p_ip) >= 3
     or (select count(*) from public.rate_limits where created_at > now() - interval '1 minute') >= 60
  then raise exception 'rate_limited'; end if;
  if exists (select 1 from public.rate_limits where ip_hash = p_ip and msg_hash = h)
  then raise exception 'duplicate'; end if;
  insert into public.messages (message, is_anonymous, display_name, category, location)
  values (btrim(p_message), p_anon, case when p_anon then null else nullif(btrim(p_name),'') end, p_category, nullif(btrim(p_location),''));
  insert into public.rate_limits (ip_hash, msg_hash) values (p_ip, h);
  insert into public.lanterns (seed) values (floor(random()*1e9)::int) returning * into l;
  perform realtime.send(jsonb_build_object('id',l.id,'seed',l.seed,'created_at',l.created_at), 'release', 'sky', true);
  return l;
end $$;
revoke execute on function public.submit_message from public, anon, authenticated;
grant execute on function public.submit_message to service_role;
