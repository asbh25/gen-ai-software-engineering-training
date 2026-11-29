package support

import (
	"crypto/rand"
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	_ "github.com/mattn/go-sqlite3"
	"sync"
	"time"
)

var ErrNotFound = errors.New("ticket not found")

type ValidationError map[string]string

func (e ValidationError) Error() string { return "ticket validation failed" }

type Store struct {
	db *sql.DB
	mu sync.Mutex
}

func Open(path string) (*Store, error) {
	db, err := sql.Open("sqlite3", path)
	if err != nil {
		return nil, err
	}
	db.SetMaxOpenConns(1)
	if _, err = db.Exec(`CREATE TABLE IF NOT EXISTS tickets (id TEXT PRIMARY KEY, body TEXT NOT NULL)`); err != nil {
		db.Close()
		return nil, err
	}
	return &Store{db: db}, nil
}
func (s *Store) Close() error { return s.db.Close() }
func uuid() string {
	var b [16]byte
	if _, err := rand.Read(b[:]); err != nil {
		panic(err)
	}
	b[6] = (b[6] & 0x0f) | 0x40
	b[8] = (b[8] & 0x3f) | 0x80
	return fmt.Sprintf("%x-%x-%x-%x-%x", b[0:4], b[4:6], b[6:8], b[8:10], b[10:16])
}
func (s *Store) save(t Ticket) error {
	body, err := json.Marshal(t)
	if err != nil {
		return err
	}
	_, err = s.db.Exec(`INSERT INTO tickets(id,body) VALUES(?,?) ON CONFLICT(id) DO UPDATE SET body=excluded.body`, t.ID, string(body))
	return err
}
func (s *Store) get(id string) (Ticket, error) {
	var body string
	var ticket Ticket
	err := s.db.QueryRow(`SELECT body FROM tickets WHERE id=?`, id).Scan(&body)
	if errors.Is(err, sql.ErrNoRows) {
		return ticket, ErrNotFound
	}
	if err != nil {
		return ticket, err
	}
	err = json.Unmarshal([]byte(body), &ticket)
	return ticket, err
}
func (s *Store) Get(id string) (Ticket, error) { s.mu.Lock(); defer s.mu.Unlock(); return s.get(id) }
func (s *Store) Create(in Input) (Ticket, error) {
	in.Normalize()
	if fields := in.Validate(); len(fields) > 0 {
		return Ticket{}, ValidationError(fields)
	}
	s.mu.Lock()
	defer s.mu.Unlock()
	now := time.Now().UTC()
	t := Ticket{Input: in, ID: uuid(), CreatedAt: now, UpdatedAt: now, Decisions: []Decision{}}
	if in.Status == "resolved" || in.Status == "closed" {
		t.ResolvedAt = &now
	}
	if in.AutoClassify {
		applyClassification(&t, "creation")
	}
	t.AutoClassify = false
	return t, s.save(t)
}
func (s *Store) Update(id string, in Input) (Ticket, error) {
	in.Normalize()
	if fields := in.Validate(); len(fields) > 0 {
		return Ticket{}, ValidationError(fields)
	}
	s.mu.Lock()
	defer s.mu.Unlock()
	t, err := s.get(id)
	if err != nil {
		return t, err
	}
	previousCategory, previousPriority := t.Category, t.Priority
	t.Input, t.UpdatedAt = in, time.Now().UTC()
	t.AutoClassify = false
	if t.Status == "resolved" || t.Status == "closed" {
		if t.ResolvedAt == nil {
			t.ResolvedAt = &t.UpdatedAt
		}
	} else {
		t.ResolvedAt = nil
	}
	if previousCategory != in.Category || previousPriority != in.Priority {
		t.ManualOverride = true
		t.Decisions = append(t.Decisions, Decision{At: t.UpdatedAt, Trigger: "manual_override", PreviousCategory: previousCategory, PreviousPriority: previousPriority, Result: Classification{Category: in.Category, Priority: in.Priority, Reasoning: "Agent override; previous automatic result retained separately", Keywords: []string{}, RuleVersion: "manual"}})
	}
	return t, s.save(t)
}
func (s *Store) Delete(id string) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	result, err := s.db.Exec(`DELETE FROM tickets WHERE id=?`, id)
	if err != nil {
		return err
	}
	n, err := result.RowsAffected()
	if err != nil {
		return err
	}
	if n == 0 {
		return ErrNotFound
	}
	return nil
}
func (s *Store) List(filters map[string]string) ([]Ticket, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	rows, err := s.db.Query(`SELECT body FROM tickets ORDER BY id`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	result := []Ticket{}
	for rows.Next() {
		var body string
		var t Ticket
		if err = rows.Scan(&body); err != nil {
			return nil, err
		}
		if err = json.Unmarshal([]byte(body), &t); err != nil {
			return nil, err
		}
		if (filters["category"] == "" || t.Category == filters["category"]) && (filters["priority"] == "" || t.Priority == filters["priority"]) && (filters["status"] == "" || t.Status == filters["status"]) {
			result = append(result, t)
		}
	}
	return result, rows.Err()
}
func (s *Store) AutoClassify(id string) (Ticket, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	t, err := s.get(id)
	if err != nil {
		return t, err
	}
	t.UpdatedAt = time.Now().UTC()
	applyClassification(&t, "explicit")
	return t, s.save(t)
}
