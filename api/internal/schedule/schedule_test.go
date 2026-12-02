package schedule

import (
	"errors"
	"slices"
	"testing"
	"time"

	"github.com/jameshschuler/cubby/api/internal/db"
)

func TestParseDay(t *testing.T) {
	tests := []struct {
		period db.Period
		value  string
		valid  bool
	}{
		{db.PeriodWeek, "0", true},
		{db.PeriodWeek, "6", true},
		{db.PeriodWeek, "7", false},
		{db.PeriodWeek, "-1", false},
		{db.PeriodMonth, "1", true},
		{db.PeriodMonth, "31", true},
		{db.PeriodMonth, "0", false},
		{db.PeriodMonth, "32", false},
		{db.PeriodMonth, "05", false},
		{db.PeriodMonth, "+5", false},
		{db.PeriodMonth, "", false},
		{db.PeriodYear, "04-15", true},
		{db.PeriodYear, "02-29", true},
		{db.PeriodYear, "02-30", false},
		{db.PeriodYear, "4-15", false},
		{db.PeriodYear, "13-01", false},
		{db.PeriodYear, "15", false},
		{db.Period("day"), "1", false},
	}

	for _, tt := range tests {
		t.Run(string(tt.period)+" "+tt.value, func(t *testing.T) {
			_, err := ParseDay(tt.period, tt.value)
			if tt.valid && err != nil {
				t.Fatalf("ParseDay(%q) = %v, want valid", tt.value, err)
			}
			if !tt.valid && !errors.Is(err, ErrInvalidDay) {
				t.Fatalf("ParseDay(%q) = %v, want ErrInvalidDay", tt.value, err)
			}
		})
	}
}

func TestDefaultDayIsValid(t *testing.T) {
	for _, period := range []db.Period{db.PeriodWeek, db.PeriodMonth, db.PeriodYear} {
		if _, err := ParseDay(period, DefaultDay(period)); err != nil {
			t.Errorf("DefaultDay(%s) = %q is not valid", period, DefaultDay(period))
		}
	}
}

func TestDue(t *testing.T) {
	losAngeles, err := time.LoadLocation("America/Los_Angeles")
	if err != nil {
		t.Fatal(err)
	}

	tests := []struct {
		name    string
		period  db.Period
		day     string
		startAt string
		now     string
		loc     *time.Location
		want    []string
	}{
		{
			name: "skips days before the schedule started", period: db.PeriodMonth, day: "15",
			startAt: "2026-10-20T09:00:00Z", now: "2026-12-01T09:00:00Z", loc: time.UTC,
			want: []string{"2026-11-01 2026-11-15T12:00:00Z"},
		},
		{
			name: "counts a contribution that lands today", period: db.PeriodMonth, day: "1",
			startAt: "2026-12-01T18:00:00Z", now: "2026-12-01T08:00:00Z", loc: time.UTC,
			want: []string{"2026-12-01 2026-12-01T12:00:00Z"},
		},
		{
			name: "moves the 31st to the last day of a short month", period: db.PeriodMonth, day: "31",
			startAt: "2026-11-01T09:00:00Z", now: "2026-12-01T09:00:00Z", loc: time.UTC,
			want: []string{"2026-11-01 2026-11-30T12:00:00Z"},
		},
		{
			name: "lands weekly on the chosen weekday", period: db.PeriodWeek, day: "5",
			startAt: "2026-11-16T09:00:00Z", now: "2026-11-29T09:00:00Z", loc: time.UTC,
			want: []string{"2026-11-15 2026-11-20T12:00:00Z", "2026-11-22 2026-11-27T12:00:00Z"},
		},
		{
			name: "moves Feb 29 to Feb 28 outside leap years", period: db.PeriodYear, day: "02-29",
			startAt: "2026-06-01T09:00:00Z", now: "2027-03-01T09:00:00Z", loc: time.UTC,
			want: []string{"2027-01-01 2027-02-28T12:00:00Z"},
		},
		{
			name: "uses the user's calendar day", period: db.PeriodMonth, day: "1",
			startAt: "2026-11-01T20:00:00Z", now: "2026-12-01T03:00:00Z", loc: losAngeles,
			want: []string{"2026-11-01 2026-11-01T20:00:00Z"},
		},
		{
			name: "nothing due yet", period: db.PeriodMonth, day: "20",
			startAt: "2026-12-01T09:00:00Z", now: "2026-12-01T09:00:00Z", loc: time.UTC,
			want: nil,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			day, err := ParseDay(tt.period, tt.day)
			if err != nil {
				t.Fatal(err)
			}

			var got []string
			for _, c := range day.Due(parseTime(t, tt.startAt), parseTime(t, tt.now), tt.loc) {
				got = append(got, c.PeriodStart.Format(time.DateOnly)+" "+c.At.UTC().Format(time.RFC3339))
			}
			if !slices.Equal(got, tt.want) {
				t.Fatalf("Due = %v, want %v", got, tt.want)
			}
		})
	}
}

func parseTime(t *testing.T, value string) time.Time {
	t.Helper()
	parsed, err := time.Parse(time.RFC3339, value)
	if err != nil {
		t.Fatal(err)
	}
	return parsed
}
