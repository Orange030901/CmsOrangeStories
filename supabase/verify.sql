-- Read-only verification for OrangeStories CMS
select tablename, rowsecurity from pg_tables where schemaname='public' and tablename in ('profiles','posts','categories','cms_settings') order by tablename;
select role, count(*) as total from public.profiles group by role order by role;
select p.id,u.email,p.display_name,p.role,p.created_at from public.profiles p left join auth.users u on u.id=p.id order by p.created_at desc;
select schemaname,tablename,policyname,cmd,roles,qual,with_check from pg_policies where schemaname in ('public','storage') order by schemaname,tablename,policyname;
select id,name,public,file_size_limit,allowed_mime_types from storage.buckets where id='cms-media';
select event_object_schema,event_object_table,trigger_name,action_timing,event_manipulation from information_schema.triggers where (event_object_schema='public' and event_object_table='profiles') or (event_object_schema='auth' and event_object_table='users') order by event_object_schema,event_object_table,trigger_name;
