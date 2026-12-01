-- OrangeStories CMS hardening migration
-- Run after schema.sql. Safe to re-run.
-- Enforces Author restrictions at the database layer (not only in the UI)
-- and maintains published_at consistently.

create or replace function public.guard_post_write()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role text;
begin
  v_role := public.current_user_role();

  if v_role = 'Author' then
    if tg_op = 'INSERT' then
      if new.created_by is distinct from (select auth.uid()) then
        raise exception 'Authors can only create posts for themselves';
      end if;
      if new.status <> 'draft' then
        raise exception 'Authors can only create draft posts';
      end if;
    else
      if old.created_by is distinct from (select auth.uid())
         or new.created_by is distinct from old.created_by
         or old.status <> 'draft'
         or new.status <> 'draft' then
        raise exception 'Authors can only edit their own draft posts';
      end if;
    end if;
  end if;

  if new.status = 'published' then
    if tg_op = 'INSERT' then
      new.published_at := coalesce(new.published_at, now());
    else
      new.published_at := coalesce(new.published_at, old.published_at, now());
    end if;
  else
    new.published_at := null;
  end if;

  return new;
end;
$$;

drop trigger if exists posts_guard_write on public.posts;
create trigger posts_guard_write
before insert or update on public.posts
for each row execute function public.guard_post_write();

-- Verify the trigger after applying:
-- select trigger_name, event_manipulation
-- from information_schema.triggers
-- where event_object_schema='public' and event_object_table='posts';
