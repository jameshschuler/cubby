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

-- name: DeleteGoalProgress :exec
delete from cubby.progress_events
where user_id = @user_id and goal_id = @goal_id;

-- name: UpdateProgressAmount :one
update cubby.progress_events set amount_cents = @amount_cents
where id = @id and user_id = @user_id
returning *;

-- Deletes only manual entries, since a deleted scheduled one would be recorded again. Returns the
-- entry's source, so callers can tell a scheduled entry from a missing one.
-- name: DeleteManualProgressEvent :one
with target as (
  select p.id, p.source from cubby.progress_events p where p.id = @id and p.user_id = @user_id
), deleted as (
  delete from cubby.progress_events e
  using target t
  where e.id = t.id and t.source = 'manual'
)
select source from target;
