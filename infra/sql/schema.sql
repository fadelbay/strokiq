create table if not exists users (
  id uuid primary key,
  handle varchar(32) unique not null,
  created_at timestamptz not null default now()
);

create table if not exists challenges (
  id uuid primary key,
  title text not null,
  seed bigint not null,
  rules jsonb not null,
  base_path jsonb not null,
  creator_id uuid references users(id),
  voting_window_start timestamptz not null,
  voting_window_end timestamptz not null,
  created_at timestamptz not null default now()
);

create table if not exists attempts (
  id uuid primary key,
  challenge_id uuid not null references challenges(id),
  user_id uuid not null references users(id),
  stroke_count int not null,
  total_length numeric not null,
  time_ms int not null,
  strokes jsonb not null,
  votes int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists votes (
  id uuid primary key,
  attempt_id uuid not null references attempts(id),
  voter_id uuid not null references users(id),
  vote_type varchar(16) not null,
  created_at timestamptz not null default now(),
  unique (attempt_id, voter_id)
);

create table if not exists reports (
  id uuid primary key,
  attempt_id uuid not null references attempts(id),
  reporter_id uuid references users(id),
  reason varchar(32) not null,
  status varchar(16) not null default 'open',
  created_at timestamptz not null default now()
);

create index if not exists idx_attempts_challenge_votes on attempts (challenge_id, votes desc);
create index if not exists idx_reports_status on reports (status, created_at desc);
