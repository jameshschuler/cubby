-- name: ListProgressEvents :many
select * from cubby.progress_events
where user_id = $1
order by event_date desc, id desc;

-- The key-share lock makes a delete running at the same time wait, so it can't leave this entry
-- behind. Other writers aren't blocked.
-- name: CreateProgressEvent :one
insert into cubby.progress_events (user_id, goal_id, amount_cents, event_date, source)
select g.user_id, g.id, @amount_cents, @event_date, 'manual'
from cubby.goals g
where g.id = @goal_id and g.user_id = @user_id
for key share of g
returning *;

-- Only for goals that still exist. The key-share lock makes a delete running at the same time wait
-- without blocking other loads, and the fixed order stops two loads deadlocking on the same rows.
-- name: RecordAutomaticContributions :exec
insert into cubby.progress_events (user_id, goal_id, amount_cents, event_date, source, period, period_start)
select g.user_id, g.id, due.amount_cents, due.event_date, 'automatic', due.period::cubby.period,
  due.period_start
from (
  select unnest(@goal_ids::uuid[]) as goal_id,
    unnest(@amounts_cents::bigint[]) as amount_cents,
    unnest(@event_dates::timestamptz[]) as event_date,
    unnest(@periods::text[]) as period,
    unnest(@period_starts::date[]) as period_start
) as due
join cubby.goals g on g.id = due.goal_id and g.user_id = @user_id
order by g.id, due.period, due.period_start
for key share of g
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
