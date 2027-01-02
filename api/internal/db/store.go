package db

import (
	"context"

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

// DueFunc lists the contributions a goal's current schedule has made due.
type DueFunc func(goal Goal) (RecordAutomaticContributionsParams, error)

// lockAndRecordDue holds the user's goal for the rest of the transaction, then records what its current
// schedule has made due. A change made next can't lose a contribution that came due since the
// last load, and two changes to the same goal can't interleave.
func lockAndRecordDue(ctx context.Context, q *Queries, goalID, userID uuid.UUID, due DueFunc) error {
	goal, err := q.LockGoal(ctx, LockGoalParams{ID: goalID, UserID: userID})
	if err != nil || due == nil {
		return err
	}
	arg, err := due(goal)
	if err != nil || len(arg.GoalIDs) == 0 {
		return err
	}
	return q.RecordAutomaticContributions(ctx, arg)
}

func (s *Store) SaveGoal(ctx context.Context, arg UpdateGoalParams, due DueFunc) (Goal, error) {
	var goal Goal
	err := s.inTx(ctx, func(q *Queries) error {
		if err := lockAndRecordDue(ctx, q, arg.ID, arg.UserID, due); err != nil {
			return err
		}
		var err error
		goal, err = q.UpdateGoal(ctx, arg)
		return err
	})
	return goal, err
}

// EndGoal records what the goal's schedule made due, then ends it. It keeps the goal and its
// history, but records no more scheduled contributions.
func (s *Store) EndGoal(ctx context.Context, arg MarkGoalEndedParams, due DueFunc) (Goal, error) {
	var goal Goal
	err := s.inTx(ctx, func(q *Queries) error {
		if err := lockAndRecordDue(ctx, q, arg.ID, arg.UserID, due); err != nil {
			return err
		}
		var err error
		goal, err = q.MarkGoalEnded(ctx, arg)
		return err
	})
	return goal, err
}

// RemoveGoal deletes a goal, and its progress unless keepHistory is set.
func (s *Store) RemoveGoal(ctx context.Context, arg DeleteGoalParams, keepHistory bool, due DueFunc) error {
	return s.inTx(ctx, func(q *Queries) error {
		if err := lockAndRecordDue(ctx, q, arg.ID, arg.UserID, due); err != nil {
			return err
		}
		if _, err := q.DeleteGoal(ctx, arg); err != nil {
			return err
		}
		if keepHistory {
			return nil
		}
		return q.DeleteGoalProgress(ctx, DeleteGoalProgressParams{UserID: arg.UserID, GoalID: arg.ID})
	})
}

// DeleteUserData erases the user's goals first, so writers holding them finish, then their
// progress and settings. Separate statements each see what those writers saved.
func (s *Store) DeleteUserData(ctx context.Context, userID uuid.UUID) error {
	return s.inTx(ctx, func(q *Queries) error {
		if err := q.LockUserGoals(ctx, userID); err != nil {
			return err
		}
		if err := q.DeleteUserGoals(ctx, userID); err != nil {
			return err
		}
		if err := q.DeleteUserProgress(ctx, userID); err != nil {
			return err
		}
		return q.DeleteUserSettings(ctx, userID)
	})
}

// MoveUserData moves a guest's goals, progress and settings to the account they logged into. It
// locks the guest's goals first, like erasing does, so a save in progress finishes before the move.
func (s *Store) MoveUserData(ctx context.Context, from, to uuid.UUID) error {
	return s.inTx(ctx, func(q *Queries) error {
		if err := q.LockUserGoals(ctx, from); err != nil {
			return err
		}
		if err := q.MoveUserGoals(ctx, MoveUserGoalsParams{FromUser: from, ToUser: to}); err != nil {
			return err
		}
		if err := q.MoveUserProgress(ctx, MoveUserProgressParams{FromUser: from, ToUser: to}); err != nil {
			return err
		}
		return q.MoveUserSettings(ctx, MoveUserSettingsParams{FromUser: from, ToUser: to})
	})
}

// SaveSettings applies the fields that are set, creating the user's settings first if needed.
func (s *Store) SaveSettings(ctx context.Context, arg UpdateSettingsParams) (Settings, error) {
	if _, err := s.GetOrCreateSettings(ctx, arg.UserID); err != nil {
		return Settings{}, err
	}
	return s.UpdateSettings(ctx, arg)
}
