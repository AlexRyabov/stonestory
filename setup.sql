-- Для нового проекта Supabase. Замените EDITOR_UUID на UUID пользователя из Authentication.
begin;

create table public.editors (
  id uuid primary key references auth.users(id) on delete cascade
);
alter table public.editors enable row level security;
revoke all on public.editors from anon, authenticated;
grant select on public.editors to authenticated;
create policy "Read own editor role" on public.editors for select
  to authenticated using (id = (select auth.uid()));
insert into public.editors (id) values ('EDITOR_UUID'::uuid);

create table public.gallery (
  id integer primary key check (id = 1),
  version integer not null default 0,
  stones jsonb check (jsonb_typeof(stones) = 'array')
);
insert into public.gallery (id) values (1);
alter table public.gallery enable row level security;
revoke all on public.gallery from anon, authenticated;
grant select on public.gallery to anon, authenticated;
grant update (version, stones) on public.gallery to authenticated;
create policy "Read gallery" on public.gallery for select to anon, authenticated using (true);
create policy "Edit gallery" on public.gallery for update to authenticated
  using (exists (select 1 from public.editors))
  with check (exists (select 1 from public.editors));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('stones', 'stones', true, 5000000, array['image/webp']);
create policy "Upload gallery photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'stones' and exists (select 1 from public.editors));

commit;
