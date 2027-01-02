package httpapi

import (
	"context"
	"net/http"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	"github.com/go-chi/cors"
	"github.com/google/uuid"
	"github.com/jameshschuler/cubby/api/internal/auth"
	"github.com/jameshschuler/cubby/api/internal/db"
	"github.com/jameshschuler/cubby/api/internal/httpjson"
)

type Authenticator interface {
	Middleware(http.Handler) http.Handler
	Verify(ctx context.Context, token string) (auth.User, error)
}

type Store interface {
	ListGoals(ctx context.Context, userID uuid.UUID) ([]db.Goal, error)
	CreateGoal(ctx context.Context, arg db.CreateGoalParams) (db.Goal, error)
	SaveGoal(ctx context.Context, arg db.UpdateGoalParams, due db.DueFunc) (db.Goal, error)
	RemoveGoal(ctx context.Context, arg db.DeleteGoalParams, keepHistory bool, due db.DueFunc) error
	EndGoal(ctx context.Context, arg db.MarkGoalEndedParams, due db.DueFunc) (db.Goal, error)
	ResumeGoal(ctx context.Context, arg db.ResumeGoalParams) (db.Goal, error)
	ListProgressEvents(ctx context.Context, userID uuid.UUID) ([]db.ProgressEvent, error)
	CreateProgressEvent(ctx context.Context, arg db.CreateProgressEventParams) (db.ProgressEvent, error)
	RecordAutomaticContributions(ctx context.Context, arg db.RecordAutomaticContributionsParams) error
	UpdateProgressAmount(ctx context.Context, arg db.UpdateProgressAmountParams) (db.ProgressEvent, error)
	DeleteManualProgressEvent(ctx context.Context, arg db.DeleteManualProgressEventParams) (db.ProgressSource, error)
	GetOrCreateSettings(ctx context.Context, userID uuid.UUID) (db.Settings, error)
	SaveSettings(ctx context.Context, arg db.UpdateSettingsParams) (db.Settings, error)
	RegisterLogoTap(ctx context.Context, userID uuid.UUID) (db.Settings, error)
	DeleteUserData(ctx context.Context, userID uuid.UUID) error
	MoveUserData(ctx context.Context, from, to uuid.UUID) error
}

type Server struct {
	store Store
	auth  Authenticator
	now   func() time.Time
}

func NewHandler(store Store, authenticator Authenticator, allowedOrigins []string, now func() time.Time) http.Handler {
	s := &Server{store: store, auth: authenticator, now: now}
	router := chi.NewRouter()
	router.Use(middleware.RequestID, middleware.Recoverer)
	router.Use(cors.Handler(cors.Options{
		AllowedOrigins: allowedOrigins,
		AllowedMethods: []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"},
		AllowedHeaders: []string{"Authorization", "Content-Type"},
		MaxAge:         300,
	}))

	router.Get("/health", health)

	router.Route("/api/v1", func(r chi.Router) {
		r.Use(authenticator.Middleware)
		r.Get("/data", handle(s.getData))
		r.Delete("/data", handle(s.deleteData))
		r.Post("/goals", handle(s.createGoal))
		r.Put("/goals/{goalID}", handle(s.updateGoal))
		r.Delete("/goals/{goalID}", handle(s.deleteGoal))
		r.Put("/goals/{goalID}/end", handle(s.endGoal))
		r.Delete("/goals/{goalID}/end", handle(s.resumeGoal))
		r.Post("/goals/{goalID}/progress", handle(s.addProgress))
		r.Patch("/progress/{eventID}", handle(s.updateProgress))
		r.Delete("/progress/{eventID}", handle(s.deleteProgress))
		r.Patch("/settings", handle(s.updateSettings))
		r.Post("/settings/logo-taps", handle(s.registerLogoTap))
		r.Post("/me/merge", handle(s.mergeUser))
	})

	return router
}

func health(w http.ResponseWriter, _ *http.Request) {
	httpjson.Write(w, http.StatusOK, map[string]string{"status": "ok"})
}
