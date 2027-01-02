-- +goose Up
alter table cubby.goals add column ended_at timestamptz;

-- +goose Down
alter table cubby.goals drop column ended_at;
