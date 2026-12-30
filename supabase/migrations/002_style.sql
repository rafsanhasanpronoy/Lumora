alter table public.lanterns add column style smallint not null default 0 check (style between 0 and 11);
drop function public.submit_message(text,boolean,text,text,text,text);

create function public.submit_message(p_message text, p_anon boolean, p_name text, p_category text, p_location text, p_ip text, p_style smallint)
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
  insert into public.lanterns (seed, style) values (floor(random()*1e9)::int, p_style) returning * into l;
  perform realtime.send(jsonb_build_object('id',l.id,'style',l.style), 'release', 'sky', true);
  return l;
end $$;
revoke execute on function public.submit_message from public, anon, authenticated;
grant execute on function public.submit_message to service_role;
