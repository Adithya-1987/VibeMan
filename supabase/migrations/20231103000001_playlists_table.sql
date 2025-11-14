-- Create playlists table for storing user Spotify playlists
create table if not exists playlists (
  id uuid primary key default uuid_generate_v4(),
  supabase_user_id uuid references auth.users(id) on delete cascade not null,
  spotify_playlist_id text not null,
  name text not null,
  description text,
  public boolean default false,
  collaborative boolean default false,
  tracks_total integer default 0,
  external_url text,
  images jsonb,
  snapshot_id text,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique(supabase_user_id, spotify_playlist_id)
);

-- RLS Policies for playlists
alter table playlists enable row level security;

create policy "Users can view their own playlists"
  on playlists for select
  using (auth.uid() = supabase_user_id);

create policy "Users can insert their own playlists"
  on playlists for insert
  with check (auth.uid() = supabase_user_id);

create policy "Users can update their own playlists"
  on playlists for update
  using (auth.uid() = supabase_user_id);

create policy "Users can delete their own playlists"
  on playlists for delete
  using (auth.uid() = supabase_user_id);

-- Trigger for updated_at
create trigger handle_updated_at_playlists
  before update on playlists
  for each row execute function update_updated_at_column();

-- Function to create playlists table if it doesn't exist (for runtime checks)
create or replace function create_playlists_table_if_not_exists()
returns void as $$
begin
  if not exists (
    select from information_schema.tables 
    where table_schema = 'public' 
    and table_name = 'playlists'
  ) then
    create table playlists (
      id uuid primary key default uuid_generate_v4(),
      supabase_user_id uuid references auth.users(id) on delete cascade not null,
      spotify_playlist_id text not null,
      name text not null,
      description text,
      public boolean default false,
      collaborative boolean default false,
      tracks_total integer default 0,
      external_url text,
      images jsonb,
      snapshot_id text,
      created_at timestamptz default now(),
      updated_at timestamptz default now(),
      unique(supabase_user_id, spotify_playlist_id)
    );
    
    alter table playlists enable row level security;
    
    create policy "Users can view their own playlists"
      on playlists for select
      using (auth.uid() = supabase_user_id);
      
    create policy "Users can insert their own playlists"
      on playlists for insert
      with check (auth.uid() = supabase_user_id);
      
    create policy "Users can update their own playlists"
      on playlists for update
      using (auth.uid() = supabase_user_id);
      
    create policy "Users can delete their own playlists"
      on playlists for delete
      using (auth.uid() = supabase_user_id);
      
    create trigger handle_updated_at_playlists
      before update on playlists
      for each row execute function update_updated_at_column();
  end if;
end;
$$ language plpgsql;
