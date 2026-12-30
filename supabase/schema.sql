create table profiles(id uuid primary key references auth.users on delete cascade, full_name text, email text, role text not null default 'user' check(role in('user','admin')), created_at timestamptz default now());
create table ebook_categories(id uuid primary key default gen_random_uuid(), name text not null unique);
create table ebooks(id uuid primary key default gen_random_uuid(), slug text not null unique, title text not null, description text default '', author text not null, price numeric(10,2) not null check(price>=0),
 category_id uuid references ebook_categories on delete set null, cover_path text, pdf_path text, purchase_url text check(purchase_url is null or purchase_url ~* '^https://'),
 status text not null default 'draft' check(status in('draft','published')), created_at timestamptz default now(), updated_at timestamptz default now());
create index on ebooks(status, created_at desc);
create index on ebooks(category_id);
create function is_admin() returns boolean language sql security definer stable set search_path=public as $$ select exists(select 1 from profiles where id=auth.uid() and role='admin') $$;
create function new_user() returns trigger language plpgsql security definer set search_path=public as $$ begin insert into profiles(id,email,full_name) values(new.id,new.email,new.raw_user_meta_data->>'full_name'); return new; end $$;
create trigger on_signup after insert on auth.users for each row execute function new_user();
alter table profiles enable row level security;
alter table ebooks enable row level security;
alter table ebook_categories enable row level security;
-- no insert/update policy on profiles: nobody can promote themselves
create policy own on profiles for select using(id=auth.uid() or is_admin());
create policy read on ebooks for select using(status='published' or is_admin());
create policy manage on ebooks for all using(is_admin()) with check(is_admin());
create policy read on ebook_categories for select using(true);
create policy manage on ebook_categories for all using(is_admin()) with check(is_admin());
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values
 ('covers','covers',true,5242880,'{image/jpeg,image/png,image/webp}'),
 ('books','books',false,52428800,'{application/pdf}');
create policy admin_files on storage.objects for all using(bucket_id in('covers','books') and is_admin()) with check(bucket_id in('covers','books') and is_admin());
-- After registering yourself, run once:
-- update profiles set role='admin' where email='you@example.com';
