package schedule

import (
	"errors"
	"fmt"
	"strconv"
	"strings"
	"time"

	"github.com/jameshschuler/cubby/api/internal/db"
)

var ErrInvalidDay = errors.New("invalid contribution day")

// Day is when a scheduled contribution lands in each period: a weekday for weekly goals, a day of
// the month for monthly goals, and a month and day for yearly goals.
type Day struct {
	period  db.Period
	weekday time.Weekday
	month   time.Month
	day     int
}

type Contribution struct {
	PeriodStart time.Time
	At          time.Time
}

func DefaultDay(period db.Period) string {
	switch period {
	case db.PeriodWeek:
		return "5"
	case db.PeriodYear:
		return "01-01"
	default:
		return "1"
	}
}

func ParseDay(period db.Period, value string) (Day, error) {
	d, err := parseDay(period, value)
	if err != nil || d.String() != value {
		return Day{}, ErrInvalidDay
	}
	return d, nil
}

func parseDay(period db.Period, value string) (Day, error) {
	switch period {
	case db.PeriodWeek:
		n, err := parseInRange(value, 0, 6)
		return Day{period: period, weekday: time.Weekday(n)}, err
	case db.PeriodMonth:
		n, err := parseInRange(value, 1, 31)
		return Day{period: period, day: n}, err
	case db.PeriodYear:
		monthText, dayText, _ := strings.Cut(value, "-")
		month, err := parseInRange(monthText, 1, 12)
		if err != nil {
			return Day{}, err
		}
		day, err := parseInRange(dayText, 1, daysIn(2000, time.Month(month)))
		return Day{period: period, month: time.Month(month), day: day}, err
	default:
		return Day{}, ErrInvalidDay
	}
}

func parseInRange(value string, low, high int) (int, error) {
	n, err := strconv.Atoi(value)
	if err != nil || n < low || n > high {
		return 0, ErrInvalidDay
	}
	return n, nil
}

func (d Day) String() string {
	switch d.period {
	case db.PeriodWeek:
		return strconv.Itoa(int(d.weekday))
	case db.PeriodYear:
		return fmt.Sprintf("%02d-%02d", d.month, d.day)
	default:
		return strconv.Itoa(d.day)
	}
}

// Due lists the contributions that land between the day the schedule started and today, both
// counted in loc. Each lands at noon so a small clock difference can't move it to another day.
func (d Day) Due(startAt, now time.Time, loc *time.Location) []Contribution {
	first := midnight(startAt.In(loc))
	today := now.In(loc)
	end := midnight(today).AddDate(0, 0, 1)

	var due []Contribution
	for start := d.periodStart(first); !start.After(today); start = d.nextPeriodStart(start) {
		at := d.landing(start)
		if !at.Before(first) && at.Before(end) {
			periodStart := time.Date(start.Year(), start.Month(), start.Day(), 0, 0, 0, 0, time.UTC)
			due = append(due, Contribution{PeriodStart: periodStart, At: at})
		}
	}
	return due
}

func (d Day) periodStart(t time.Time) time.Time {
	switch d.period {
	case db.PeriodWeek:
		return time.Date(t.Year(), t.Month(), t.Day()-int(t.Weekday()), 0, 0, 0, 0, t.Location())
	case db.PeriodYear:
		return time.Date(t.Year(), time.January, 1, 0, 0, 0, 0, t.Location())
	default:
		return time.Date(t.Year(), t.Month(), 1, 0, 0, 0, 0, t.Location())
	}
}

func (d Day) nextPeriodStart(start time.Time) time.Time {
	switch d.period {
	case db.PeriodWeek:
		return time.Date(start.Year(), start.Month(), start.Day()+7, 0, 0, 0, 0, start.Location())
	case db.PeriodYear:
		return time.Date(start.Year()+1, time.January, 1, 0, 0, 0, 0, start.Location())
	default:
		return time.Date(start.Year(), start.Month()+1, 1, 0, 0, 0, 0, start.Location())
	}
}

// landing clamps days past the end of a month to its last day, so the 31st lands on Nov 30.
func (d Day) landing(start time.Time) time.Time {
	year, month, day := start.Year(), start.Month(), start.Day()
	switch d.period {
	case db.PeriodWeek:
		day += int(d.weekday)
	case db.PeriodYear:
		month, day = d.month, min(d.day, daysIn(year, d.month))
	default:
		day = min(d.day, daysIn(year, month))
	}
	return time.Date(year, month, day, 12, 0, 0, 0, start.Location())
}

func midnight(t time.Time) time.Time {
	return time.Date(t.Year(), t.Month(), t.Day(), 0, 0, 0, 0, t.Location())
}

func daysIn(year int, month time.Month) int {
	return time.Date(year, month+1, 0, 0, 0, 0, 0, time.UTC).Day()
}
