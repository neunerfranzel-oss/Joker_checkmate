-- Joker_checkmate.com – Datenbank für Konten, Online-Partien, Chat-Sätze, Fortschritt und Rangliste.
-- Einmal im Supabase-Dashboard unter "SQL Editor" ausführen (siehe docs/ONLINE-SETUP.md).
-- Schreibzugriffe auf Partien laufen ausschliesslich über die Edge Function "play"
-- (prüft Züge, Uhr und Elo). Clients dürfen nur lesen – ausser Chat-Sätze und eigener Fortschritt.

-- ---------------------------------------------------------------- Profile
create table if not exists public.profiles (
    id uuid primary key references auth.users (id) on delete cascade,
    username text not null unique check (username ~ '^[A-Za-z0-9_]{3,20}$'),
    -- Vergleichsschlüssel (siehe usernameKey in logic.mjs): Gross/Klein, _ und 0/1/3/4/5 zählen nicht,
    -- damit niemand einen Namen „kopieren“ kann (z. B. Joker_Checkmate vs. jokercheckmate vs. J0ker_checkmate).
    username_key text generated always as (translate(lower(username), '01345_', 'oleas')) stored unique,
    username_set boolean not null default false,
    elo integer not null default 100 check (elo >= 0),
    games integer not null default 0,
    wins integer not null default 0,
    draws integer not null default 0,
    losses integer not null default 0,
    banned_until timestamptz,                       -- Fair-Play-Sperre (1. Mal: 7 Tage)
    ban_permanent boolean not null default false,   -- 2. Mal: dauerhaft
    ban_count integer not null default 0,
    created_at timestamptz not null default now()
);
-- Bewusst keine E-Mail, kein Klarname: Profile sind öffentlich sichtbar (Rangliste).

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
    candidate text;
begin
    loop
        candidate := 'Spieler' || lpad((floor(random() * 1000000))::int::text, 6, '0');
        exit when not exists (select 1 from public.profiles
                              where username_key = translate(lower(candidate), '01345_', 'oleas'));
    end loop;
    insert into public.profiles (id, username) values (new.id, candidate);
    return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
    for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------- Partien
create table if not exists public.games (
    id uuid primary key default gen_random_uuid(),
    status text not null default 'waiting' check (status in ('waiting', 'active', 'finished')),
    private boolean not null default false,
    tc text not null check (tc in ('bullet', 'blitz', 'rapid')),
    created_by uuid references public.profiles (id) on delete set null,
    white uuid references public.profiles (id) on delete set null,
    black uuid references public.profiles (id) on delete set null,
    fen text not null default 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    moves text not null default '',
    ply integer not null default 0,
    white_ms integer not null,
    black_ms integer not null,
    turn_started_at timestamptz,
    last_move_at timestamptz,
    draw_offer uuid,
    result text check (result in ('1-0', '0-1', '1/2-1/2', '*')),
    reason text,
    white_elo integer,
    black_elo integer,
    white_diff integer,
    black_diff integer,
    move_times text not null default '',            -- verbrauchte Zeit je Halbzug in ms (für Anti-Cheat)
    analyzed boolean not null default false,        -- von der Anti-Cheat-KI geprüft
    seek_ping timestamptz not null default now(),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);
create index if not exists games_waiting_idx on public.games (tc, created_at) where status = 'waiting' and private = false;
create index if not exists games_white_idx on public.games (white, created_at desc);
create index if not exists games_black_idx on public.games (black, created_at desc);

-- Realtime: vollständige Zeilen bei Änderungen senden
alter table public.games replica identity full;

create index if not exists games_unanalyzed_idx on public.games (created_at) where status = 'finished' and analyzed = false;

-- ---------------------------------------------------------------- Anti-Cheat-Berichte (nur Server)
create table if not exists public.cheat_reports (
    id bigint generated always as identity primary key,
    user_id uuid references public.profiles (id) on delete cascade,
    game_id uuid references public.games (id) on delete set null,
    moves integer not null,
    acpl numeric not null,          -- durchschnittlicher Verlust in Hundertstel-Bauern
    match_rate numeric not null,    -- Anteil Engine-Bestzüge
    action text not null check (action in ('ban_week', 'ban_permanent')),
    created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- Chat (nur vordefinierte Sätze)
create table if not exists public.game_chat (
    id bigint generated always as identity primary key,
    game_id uuid not null references public.games (id) on delete cascade,
    user_id uuid not null references public.profiles (id) on delete cascade,
    code smallint not null check (code between 1 and 10),
    created_at timestamptz not null default now()
);
create index if not exists game_chat_game_idx on public.game_chat (game_id, created_at);

-- ---------------------------------------------------------------- Fortschritt (Lektionen, Lernaufgaben)
create table if not exists public.progress (
    user_id uuid primary key references public.profiles (id) on delete cascade,
    data jsonb not null default '{}'::jsonb,
    updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- Zugriffsregeln (Row Level Security)
alter table public.profiles enable row level security;
alter table public.games enable row level security;
alter table public.game_chat enable row level security;
alter table public.progress enable row level security;
alter table public.cheat_reports enable row level security;   -- keine Policy: nur Service-Rolle

drop policy if exists "Profile sind öffentlich lesbar" on public.profiles;
create policy "Profile sind öffentlich lesbar" on public.profiles for select using (true);

drop policy if exists "Spieler sehen eigene Partien" on public.games;
create policy "Spieler sehen eigene Partien" on public.games for select to authenticated
    using (auth.uid() in (white, black, created_by) or (status = 'waiting' and private));

-- Anzahl Chat-Sätze eines Spielers in einer Partie (Obergrenze gegen Spam)
create or replace function public.chat_count(p_game uuid, p_user uuid)
returns integer language sql stable security definer set search_path = public as $$
    select count(*)::int from public.game_chat where game_id = p_game and user_id = p_user
$$;

-- Beendete, gewertete Partien sind öffentlich (Spielverlauf im Profil), laufende nur für die Spieler.
drop policy if exists "Beendete Partien sind öffentlich" on public.games;
create policy "Beendete Partien sind öffentlich" on public.games for select
    using (status = 'finished' and result in ('1-0', '0-1', '1/2-1/2'));

drop policy if exists "Spieler sehen Chat ihrer Partien" on public.game_chat;
create policy "Spieler sehen Chat ihrer Partien" on public.game_chat for select to authenticated
    using (exists (select 1 from public.games g where g.id = game_id and auth.uid() in (g.white, g.black)));

drop policy if exists "Spieler senden Chat-Sätze" on public.game_chat;
create policy "Spieler senden Chat-Sätze" on public.game_chat for insert to authenticated
    with check (
        user_id = auth.uid()
        and exists (select 1 from public.games g where g.id = game_id and auth.uid() in (g.white, g.black))
        and public.chat_count(game_id, auth.uid()) < 60
    );

drop policy if exists "Eigener Fortschritt" on public.progress;
create policy "Eigener Fortschritt" on public.progress for all to authenticated
    using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Clients dürfen Profile und Partien nicht direkt ändern (nur die Edge Function mit Service-Rolle).
revoke insert, update, delete on public.profiles from anon, authenticated;
revoke insert, update, delete on public.games from anon, authenticated;

-- ---------------------------------------------------------------- Rangliste (ohne gesperrte Konten)
create or replace view public.leaderboard as
    select id, username, elo, games, wins, draws, losses
    from public.profiles
    where games > 0 and not ban_permanent and (banned_until is null or banned_until < now())
    order by elo desc, games desc
    limit 100;
grant select on public.leaderboard to anon, authenticated;

-- ---------------------------------------------------------------- Gegnersuche (atomar)
-- Sucht eine wartende öffentliche Partie derselben Bedenkzeit (aktiv gesucht in den letzten 30 s)
-- und tritt bei; sonst wird eine neue wartende Partie angelegt. Gibt die Partie-ID zurück.
create or replace function public.match_seek(p_user uuid, p_tc text, p_ms integer)
returns uuid language plpgsql security definer set search_path = public as $$
declare
    g public.games;
    new_id uuid;
begin
    -- eigene alte Suchen aufräumen
    update public.games set status = 'finished', result = '*', reason = 'abort', updated_at = now()
        where created_by = p_user and status = 'waiting' and private = false;

    select * into g from public.games
        where status = 'waiting' and private = false and tc = p_tc
          and created_by <> p_user and seek_ping > now() - interval '30 seconds'
        order by created_at
        limit 1
        for update skip locked;

    if found then
        if random() < 0.5 then
            update public.games set white = g.created_by, black = p_user, status = 'active',
                turn_started_at = now(), updated_at = now() where id = g.id;
        else
            update public.games set white = p_user, black = g.created_by, status = 'active',
                turn_started_at = now(), updated_at = now() where id = g.id;
        end if;
        return g.id;
    end if;

    insert into public.games (tc, created_by, white_ms, black_ms)
        values (p_tc, p_user, p_ms, p_ms) returning id into new_id;
    return new_id;
end $$;

-- Einladung per Link annehmen
create or replace function public.join_challenge(p_user uuid, p_game uuid)
returns text language plpgsql security definer set search_path = public as $$
declare
    g public.games;
begin
    select * into g from public.games where id = p_game for update;
    if not found then return 'not_found'; end if;
    if g.status <> 'waiting' then return 'not_waiting'; end if;
    if g.created_by = p_user then return 'own_game'; end if;
    if random() < 0.5 then
        update public.games set white = g.created_by, black = p_user, status = 'active',
            turn_started_at = now(), updated_at = now() where id = g.id;
    else
        update public.games set white = p_user, black = g.created_by, status = 'active',
            turn_started_at = now(), updated_at = now() where id = g.id;
    end if;
    return 'ok';
end $$;

revoke execute on function public.match_seek(uuid, text, integer) from public, anon, authenticated;
revoke execute on function public.join_challenge(uuid, uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------- Realtime aktivieren
do $$
begin
    begin
        alter publication supabase_realtime add table public.games;
    exception when duplicate_object then null;
    end;
    begin
        alter publication supabase_realtime add table public.game_chat;
    exception when duplicate_object then null;
    end;
end $$;
