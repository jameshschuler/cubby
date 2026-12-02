-- +goose Up
alter table cubby.cubby_migrations enable row level security;
revoke all on cubby.cubby_migrations from anon, authenticated;

create type cubby.period as enum ('week', 'month', 'year');
create type cubby.account_type as enum (
  'hysa',
  'individual brokerage',
  'roth ira',
  '401k',
  '529',
  'traditional ira',
  'utma',
  'hsa',
  'fidelity cash management',
  'crypto',
  'other'
);
create type cubby.progress_source as enum ('manual', 'automatic');
create type cubby.savings_target_mode as enum ('rate', 'yearly-goal');
create type cubby.income_frequency as enum ('monthly', 'yearly');

-- +goose StatementBegin
create function cubby.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end
$$;
-- +goose StatementEnd

create table cubby.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  institution text not null default '',
  account_type cubby.account_type,
  target_cents bigint not null check (target_cents > 0),
  is_recurring boolean not null,
  period cubby.period not null default 'month',
  auto_contribution_cents bigint check (auto_contribution_cents > 0),
  auto_contribution_day text,
  auto_contribution_start_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint goals_schedule_complete
    check ((auto_contribution_cents is null) = (auto_contribution_day is null)),
  constraint goals_schedule_needs_recurring
    check (is_recurring or auto_contribution_cents is null),
  constraint goals_auto_contribution_day_format check (
    auto_contribution_day is null
    or (period = 'week' and auto_contribution_day ~ '^[0-6]$')
    or (period = 'month' and auto_contribution_day ~ '^([1-9]|[12][0-9]|3[01])$')
    or (period = 'year' and auto_contribution_day ~ '^(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$')
  )
);

create index goals_user_id_idx on cubby.goals (user_id);

-- No foreign key on goal_id: deleting a goal can keep its history.
create table cubby.progress_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  goal_id uuid not null,
  amount_cents bigint not null,
  event_date timestamptz not null,
  source cubby.progress_source not null,
  period cubby.period,
  period_start date,
  created_at timestamptz not null default now(),
  constraint progress_events_schedule_matches_source
    check ((source = 'automatic') = (period is not null) and (period is null) = (period_start is null))
);

create index progress_events_user_date_idx on cubby.progress_events (user_id, event_date);
create index progress_events_goal_id_idx on cubby.progress_events (goal_id);

-- One scheduled contribution per goal per period, however many devices sync at once. The period
-- is part of the key, so switching a goal from monthly to yearly still records the yearly one.
create unique index progress_events_period_key
  on cubby.progress_events (user_id, goal_id, period, period_start)
  where period_start is not null;

create table cubby.settings (
  user_id uuid primary key references auth.users (id) on delete cascade,
  savings_target_mode cubby.savings_target_mode not null default 'rate',
  target_rate_bps integer not null default 1500 check (target_rate_bps between 0 and 10000),
  yearly_goal_cents bigint not null default 0 check (yearly_goal_cents >= 0),
  income_cents bigint not null default 0 check (income_cents >= 0),
  income_frequency cubby.income_frequency not null default 'monthly',
  has_completed_onboarding boolean not null default false,
  logo_tap_count integer not null default 0 check (logo_tap_count >= 0),
  updated_at timestamptz not null default now()
);

create trigger goals_set_updated_at before update on cubby.goals
  for each row execute function cubby.set_updated_at();
create trigger settings_set_updated_at before update on cubby.settings
  for each row execute function cubby.set_updated_at();

alter table cubby.goals enable row level security;
alter table cubby.progress_events enable row level security;
alter table cubby.settings enable row level security;
revoke all on cubby.goals, cubby.progress_events, cubby.settings from anon, authenticated;

-- +goose Down
drop table cubby.settings;
drop table cubby.progress_events;
drop table cubby.goals;
drop function cubby.set_updated_at();
drop type cubby.income_frequency;
drop type cubby.savings_target_mode;
drop type cubby.progress_source;
drop type cubby.account_type;
drop type cubby.period;
