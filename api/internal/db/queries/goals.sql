-- name: ListGoals :many
select * from cubby.goals
where user_id = $1
order by created_at desc, id desc;

-- name: GetGoal :one
select * from cubby.goals
where id = @id and user_id = @user_id;

-- name: LockGoal :one
select id from cubby.goals
where id = @id and user_id = @user_id
for update;

-- name: CreateGoal :one
with onboarded as (
  insert into cubby.settings (user_id, has_completed_onboarding)
  values (@user_id, true)
  on conflict (user_id) do update set has_completed_onboarding = true
)
insert into cubby.goals (
  user_id, name, institution, account_type, target_cents, is_recurring, period,
  auto_contribution_cents, auto_contribution_day
)
values (
  @user_id, @name, @institution, sqlc.narg(account_type), @target_cents, @is_recurring, @period,
  sqlc.narg(auto_contribution_cents), sqlc.narg(auto_contribution_day)
)
returning *;

-- name: UpdateGoal :one
update cubby.goals set
  name = @name,
  institution = @institution,
  account_type = sqlc.narg(account_type),
  target_cents = @target_cents,
  is_recurring = @is_recurring,
  period = @period,
  auto_contribution_cents = sqlc.narg(auto_contribution_cents),
  auto_contribution_day = sqlc.narg(auto_contribution_day),
  -- A changed schedule only applies from now on.
  auto_contribution_start_at = case
    when is_recurring <> @is_recurring
      or period <> @period
      or auto_contribution_cents is distinct from sqlc.narg(auto_contribution_cents)
      or auto_contribution_day is distinct from sqlc.narg(auto_contribution_day)
    then now()
    else auto_contribution_start_at
  end
where id = @id and user_id = @user_id
returning *;

-- name: DeleteGoal :one
delete from cubby.goals
where id = @id and user_id = @user_id
returning id;
