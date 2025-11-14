-- Enable UUID extension if not already enabled
create extension if not exists "uuid-ossp" with schema extensions;

-- User profiles table to store additional user information
create table if not exists user_profiles (
  id uuid references auth.users(id) on delete cascade primary key,
  display_name text,
  email text,
  avatar_url text,
  spotify_user_id text,
  spotify_connected boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- RLS Policies for user_profiles
alter table user_profiles enable row level security;

create policy "Users can view their own profile"
  on user_profiles for select
  using (auth.uid() = id);

create policy "Users can update their own profile"
  on user_profiles for update
  using (auth.uid() = id);

-- Spotify tokens table to store OAuth tokens
create table if not exists spotify_tokens (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade,
  access_token text not null,
  refresh_token text not null,
  expires_at timestamptz not null,
  token_type text,
  scope text,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique(user_id)
);

-- RLS Policies for spotify_tokens
alter table spotify_tokens enable row level security;

create policy "Users can view their own tokens"
  on spotify_tokens for select
  using (auth.uid() = user_id);

create policy "Users can update their own tokens"
  on spotify_tokens for update
  using (auth.uid() = user_id);

-- Liked songs table
create table if not exists liked_songs (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade,
  spotify_track_id text not null,
  track_name text not null,
  artists jsonb not null,
  album jsonb not null,
  preview_url text,
  external_url text,
  duration_ms integer,
  added_at timestamptz default now(),
  unique(user_id, spotify_track_id)
);

-- RLS Policies for liked_songs
alter table liked_songs enable row level security;

create policy "Users can view their liked songs"
  on liked_songs for select
  using (auth.uid() = user_id);

create policy "Users can insert their liked songs"
  on liked_songs for insert
  with check (auth.uid() = user_id);

-- Play history table
create table if not exists play_history (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users(id) on delete cascade,
  spotify_track_id text not null,
  track jsonb not null,
  played_at timestamptz not null,
  context jsonb,
  unique(user_id, spotify_track_id, played_at)
);

-- RLS Policies for play_history
alter table play_history enable row level security;

create policy "Users can view their play history"
  on play_history for select
  using (auth.uid() = user_id);

create policy "Users can insert their play history"
  on play_history for insert
  with check (auth.uid() = user_id);

-- Function to update updated_at timestamp
create or replace function update_updated_at_column()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- Triggers for updated_at
create trigger handle_updated_at_user_profiles
  before update on user_profiles
  for each row execute function update_updated_at_column();

create trigger handle_updated_at_spotify_tokens
  before update on spotify_tokens
  for each row execute function update_updated_at_column();

-- Function to create a new user profile when a new user signs up
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.user_profiles (id, email, display_name, avatar_url)
  values (
    new.id,
    new.email,
    new.raw_user_meta_data->>'name',
    new.raw_user_meta_data->>'avatar_url'
  );
  return new;
end;
$$ language plpgsql security definer;

-- Trigger the function every time a user is created
create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Function to update user profile when user is updated
drop trigger if exists on_auth_user_updated on auth.users;

create or replace function public.handle_updated_user()
returns trigger as $$
begin
  update public.user_profiles
  set 
    email = new.email,
    display_name = new.raw_user_meta_data->>'name',
    avatar_url = new.raw_user_meta_data->>'avatar_url',
    updated_at = now()
  where id = new.id;
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_updated
  after update on auth.users
  for each row execute procedure public.handle_updated_user();

-- Function to get or create a user profile
create or replace function public.get_or_create_user_profile()
returns json as $$
declare
  user_id uuid;
  user_profile json;
begin
  user_id := auth.uid();
  
  select to_json(p) into user_profile
  from public.user_profiles p
  where p.id = user_id;
  
  if user_profile is null then
    insert into public.user_profiles (id, email)
    values (user_id, auth.jwt() ->> 'email')
    returning to_json(public.user_profiles.*) into user_profile;
  end if;
  
  return user_profile;
end;
$$ language plpgsql security definer;
