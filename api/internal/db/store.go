package db

import (
	"context"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgxpool"
)

type Store struct {
	*Queries
	pool *pgxpool.Pool
}

func NewStore(pool *pgxpool.Pool) *Store {
	return &Store{Queries: New(pool), pool: pool}
}

func (s *Store) inTx(ctx context.Context, fn func(q *Queries) error) error {
	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	if err := fn(s.WithTx(tx)); err != nil {
		return err
	}
	return tx.Commit(ctx)
}

// RemoveGoal deletes a goal, and its progress unless keepHistory is set.
func (s *Store) RemoveGoal(ctx context.Context, arg DeleteGoalParams, keepHistory bool) error {
	return s.inTx(ctx, func(q *Queries) error {
		if _, err := q.DeleteGoal(ctx, arg); err != nil {
			return err
		}
		if keepHistory {
			return nil
		}
		return q.DeleteGoalProgress(ctx, DeleteGoalProgressParams{UserID: arg.UserID, GoalID: arg.ID})
	})
}

type ReplaceProgressParams struct {
	UserID      uuid.UUID
	GoalID      uuid.UUID
	AmountCents int64
	EventDate   time.Time
	FromDate    *time.Time
	ToDate      *time.Time
}

// ReplaceProgress sets a goal's total between FromDate and ToDate (or for all time, without them)
// to AmountCents. Scheduled contributions stay, so the manual entries are replaced with one entry
// for whatever the scheduled ones don't cover.
func (s *Store) ReplaceProgress(ctx context.Context, arg ReplaceProgressParams) error {
	return s.inTx(ctx, func(q *Queries) error {
		if _, err := q.LockGoal(ctx, LockGoalParams{ID: arg.GoalID, UserID: arg.UserID}); err != nil {
			return err
		}
		automatic, err := q.SumAutomaticProgress(ctx, SumAutomaticProgressParams{
			UserID: arg.UserID, GoalID: arg.GoalID, FromDate: arg.FromDate, ToDate: arg.ToDate,
		})
		if err != nil {
			return err
		}
		if err := q.DeleteManualProgress(ctx, DeleteManualProgressParams{
			UserID: arg.UserID, GoalID: arg.GoalID, FromDate: arg.FromDate, ToDate: arg.ToDate,
		}); err != nil {
			return err
		}
		manual := arg.AmountCents - automatic
		if manual == 0 {
			return nil
		}
		_, err = q.CreateProgressEvent(ctx, CreateProgressEventParams{
			UserID: arg.UserID, GoalID: arg.GoalID, AmountCents: manual, EventDate: arg.EventDate,
		})
		return err
	})
}

// SaveSettings applies the fields that are set, creating the user's settings first if needed.
func (s *Store) SaveSettings(ctx context.Context, arg UpdateSettingsParams) (Settings, error) {
	if _, err := s.GetOrCreateSettings(ctx, arg.UserID); err != nil {
		return Settings{}, err
	}
	return s.UpdateSettings(ctx, arg)
}
