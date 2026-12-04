-- name: GetOrCreateSettings :one
insert into cubby.settings (user_id) values ($1)
on conflict (user_id) do update set user_id = excluded.user_id
returning *;

-- name: UpdateSettings :one
update cubby.settings set
  savings_target_mode = coalesce(sqlc.narg(savings_target_mode), savings_target_mode),
  target_rate_bps = coalesce(sqlc.narg(target_rate_bps), target_rate_bps),
  yearly_goal_cents = coalesce(sqlc.narg(yearly_goal_cents), yearly_goal_cents),
  income_cents = coalesce(sqlc.narg(income_cents), income_cents),
  income_frequency = coalesce(sqlc.narg(income_frequency), income_frequency),
  has_completed_onboarding = coalesce(sqlc.narg(has_completed_onboarding), has_completed_onboarding)
where user_id = @user_id
returning *;

-- name: RegisterLogoTap :one
insert into cubby.settings (user_id, logo_tap_count) values ($1, 1)
on conflict (user_id) do update set logo_tap_count = cubby.settings.logo_tap_count + 1
returning *;

-- Locks in id order, like recording contributions does, so the two can't deadlock.
-- name: LockUserGoals :exec
select id from cubby.goals where user_id = $1 order by id for update;

-- name: DeleteUserGoals :exec
delete from cubby.goals where user_id = $1;

-- name: DeleteUserProgress :exec
delete from cubby.progress_events where user_id = $1;

-- name: DeleteUserSettings :exec
delete from cubby.settings where user_id = $1;

-- name: MoveUserGoals :exec
update cubby.goals set user_id = @to_user where user_id = @from_user;

-- name: MoveUserProgress :exec
update cubby.progress_events set user_id = @to_user where user_id = @from_user;

-- An account that finished onboarding keeps its settings. Otherwise the guest's replace them.
-- name: MoveUserSettings :exec
with moved as (
  delete from cubby.settings s where s.user_id = @from_user returning s.*
)
insert into cubby.settings (
  user_id, savings_target_mode, target_rate_bps, yearly_goal_cents, income_cents,
  income_frequency, has_completed_onboarding, logo_tap_count
)
select
  @to_user, moved.savings_target_mode, moved.target_rate_bps, moved.yearly_goal_cents,
  moved.income_cents, moved.income_frequency, moved.has_completed_onboarding, moved.logo_tap_count
from moved
on conflict (user_id) do update set
  savings_target_mode = excluded.savings_target_mode,
  target_rate_bps = excluded.target_rate_bps,
  yearly_goal_cents = excluded.yearly_goal_cents,
  income_cents = excluded.income_cents,
  income_frequency = excluded.income_frequency,
  has_completed_onboarding = excluded.has_completed_onboarding,
  logo_tap_count = excluded.logo_tap_count
where not cubby.settings.has_completed_onboarding;
