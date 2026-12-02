-- name: ListProgressEvents :many
select * from cubby.progress_events
where user_id = $1
order by event_date desc, id desc;

-- name: CreateProgressEvent :one
insert into cubby.progress_events (user_id, goal_id, amount_cents, event_date, source)
select g.user_id, g.id, @amount_cents, @event_date, 'manual'
from cubby.goals g
where g.id = @goal_id and g.user_id = @user_id
returning *;

-- name: RecordAutomaticContributions :exec
insert into cubby.progress_events (user_id, goal_id, amount_cents, event_date, source, period, period_start)
select @user_id, unnest(@goal_ids::uuid[]), unnest(@amounts_cents::bigint[]),
  unnest(@event_dates::timestamptz[]), 'automatic', unnest(@periods::text[])::cubby.period,
  unnest(@period_starts::date[])
on conflict (user_id, goal_id, period, period_start) where period_start is not null do nothing;

-- name: SumAutomaticProgress :one
select coalesce(sum(amount_cents), 0)::bigint from cubby.progress_events
where user_id = @user_id and goal_id = @goal_id and source = 'automatic'
  and (sqlc.narg(from_date)::timestamptz is null or event_date >= sqlc.narg(from_date))
  and (sqlc.narg(to_date)::timestamptz is null or event_date < sqlc.narg(to_date));

-- name: DeleteManualProgress :exec
delete from cubby.progress_events
where user_id = @user_id and goal_id = @goal_id and source = 'manual'
  and (sqlc.narg(from_date)::timestamptz is null or event_date >= sqlc.narg(from_date))
  and (sqlc.narg(to_date)::timestamptz is null or event_date < sqlc.narg(to_date));

-- name: DeleteGoalProgress :exec
delete from cubby.progress_events
where user_id = @user_id and goal_id = @goal_id;
