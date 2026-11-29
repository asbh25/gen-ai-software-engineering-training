package support

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"strings"
	"testing"
)

func fixture() Input {
	return Input{CustomerID: "customer-1", CustomerEmail: "ada@example.com", CustomerName: "Ada", Subject: "Login problem", Description: "I cannot login to my account.", Metadata: Metadata{Source: "api", DeviceType: "desktop"}}
}
func testStore(t testing.TB) *Store {
	t.Helper()
	s, err := Open(filepath.Join(t.TempDir(), "tickets.db"))
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { s.Close() })
	return s
}
func createTicket(t testing.TB, s *Store, in Input) Ticket {
	t.Helper()
	ticket, err := s.Create(in)
	if err != nil {
		t.Fatal(err)
	}
	return ticket
}
func call(h http.Handler, method, path string, body any) *httptest.ResponseRecorder {
	var data []byte
	if body != nil {
		data, _ = json.Marshal(body)
	}
	r := httptest.NewRequest(method, path, bytes.NewReader(data))
	w := httptest.NewRecorder()
	h.ServeHTTP(w, r)
	return w
}
func TestTicketAPI(t *testing.T) {
	cases := []struct {
		name string
		run  func(*testing.T, *Store, http.Handler)
	}{
		{"create", func(t *testing.T, s *Store, h http.Handler) {
			w := call(h, "POST", "/tickets", fixture())
			if w.Code != 201 || w.Header().Get("Location") == "" {
				t.Fatal(w.Code, w.Body)
			}
			var ticket Ticket
			json.Unmarshal(w.Body.Bytes(), &ticket)
			if !validID.MatchString(ticket.ID) || ticket.CreatedAt.IsZero() {
				t.Fatal(ticket)
			}
		}},
		{"list", func(t *testing.T, s *Store, h http.Handler) {
			createTicket(t, s, fixture())
			w := call(h, "GET", "/tickets", nil)
			var list []Ticket
			json.Unmarshal(w.Body.Bytes(), &list)
			if w.Code != 200 || len(list) != 1 {
				t.Fatal(w.Code, w.Body)
			}
		}},
		{"detail", func(t *testing.T, s *Store, h http.Handler) {
			ticket := createTicket(t, s, fixture())
			w := call(h, "GET", "/tickets/"+ticket.ID, nil)
			if w.Code != 200 || !strings.Contains(w.Body.String(), ticket.ID) {
				t.Fatal(w.Code, w.Body)
			}
		}},
		{"replace", func(t *testing.T, s *Store, h http.Handler) {
			ticket := createTicket(t, s, fixture())
			in := fixture()
			in.Subject = "Changed subject"
			w := call(h, "PUT", "/tickets/"+ticket.ID, in)
			if w.Code != 200 || !strings.Contains(w.Body.String(), "Changed subject") {
				t.Fatal(w.Code, w.Body)
			}
		}},
		{"delete", func(t *testing.T, s *Store, h http.Handler) {
			ticket := createTicket(t, s, fixture())
			if call(h, "DELETE", "/tickets/"+ticket.ID, nil).Code != 204 || call(h, "GET", "/tickets/"+ticket.ID, nil).Code != 404 {
				t.Fatal("delete failed")
			}
		}},
		{"missing", func(t *testing.T, s *Store, h http.Handler) {
			for _, method := range []string{"GET", "PUT", "DELETE", "POST"} {
				path := "/tickets/00000000-0000-4000-8000-000000000000"
				if method == "POST" {
					path += "/auto-classify"
				}
				w := call(h, method, path, fixture())
				if w.Code != 404 {
					t.Fatal(method, w.Code, w.Body)
				}
			}
		}},
		{"invalid id", func(t *testing.T, s *Store, h http.Handler) {
			if call(h, "GET", "/tickets/invalid", nil).Code != 400 {
				t.Fatal("invalid UUID accepted")
			}
		}},
		{"validation", func(t *testing.T, s *Store, h http.Handler) {
			in := fixture()
			in.CustomerEmail = "bad"
			if call(h, "POST", "/tickets", in).Code != 400 {
				t.Fatal("bad email accepted")
			}
			ticket := createTicket(t, s, fixture())
			if call(h, "PUT", "/tickets/"+ticket.ID, in).Code != 400 {
				t.Fatal("bad update accepted")
			}
		}},
		{"json syntax", func(t *testing.T, s *Store, h http.Handler) {
			for _, body := range []string{"{", `{} {}`, `{"unknown":1}`} {
				w := httptest.NewRecorder()
				h.ServeHTTP(w, httptest.NewRequest("POST", "/tickets", strings.NewReader(body)))
				if w.Code != 400 {
					t.Fatal(w.Code, w.Body)
				}
			}
		}},
		{"filters", func(t *testing.T, s *Store, h http.Handler) {
			in := fixture()
			in.Category = "account_access"
			in.Priority = "urgent"
			createTicket(t, s, in)
			for _, query := range []string{"category=account_access", "priority=urgent", "status=new", "category=account_access&priority=urgent"} {
				w := call(h, "GET", "/tickets?"+query, nil)
				var list []Ticket
				json.Unmarshal(w.Body.Bytes(), &list)
				if w.Code != 200 || len(list) != 1 {
					t.Fatal(query, w.Code, w.Body)
				}
			}
			if call(h, "GET", "/tickets?priority=invalid", nil).Code != 400 {
				t.Fatal("bad filter accepted")
			}
		}},
		{"classification", func(t *testing.T, s *Store, h http.Handler) {
			ticket := createTicket(t, s, fixture())
			w := call(h, "POST", "/tickets/"+ticket.ID+"/auto-classify", nil)
			var c Classification
			json.Unmarshal(w.Body.Bytes(), &c)
			if w.Code != 200 || c.Category != "account_access" || c.Confidence < 0 || c.Confidence > 1 {
				t.Fatal(w.Code, w.Body)
			}
		}},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) { s := testStore(t); tc.run(t, s, NewHandler(s)) })
	}
}
func TestTransportAndStorageErrors(t *testing.T) {
	s := testStore(t)
	h := NewHandler(s)
	if call(h, "GET", "/health", nil).Code != 200 {
		t.Fatal("health")
	}
	w := httptest.NewRecorder()
	h.ServeHTTP(w, httptest.NewRequest("POST", "/tickets", strings.NewReader(strings.Repeat("x", MaxUpload+1))))
	if w.Code != 413 {
		t.Fatal(w.Code)
	}
	if call(h, "GET", "/tickets?category=other&priority=low", nil).Body.String() != "[]\n" {
		t.Fatal("empty list")
	}
	s.db.Exec(`INSERT INTO tickets VALUES('corrupt','broken')`)
	if _, err := s.Get("corrupt"); err == nil {
		t.Fatal("corrupt record accepted")
	}
	if call(h, "GET", "/tickets", nil).Code != 500 {
		t.Fatal("expected storage error")
	}
	s.Close()
	for _, method := range []string{"GET", "PUT", "DELETE", "POST"} {
		path := "/tickets/00000000-0000-4000-8000-000000000000"
		if method == "POST" {
			path += "/auto-classify"
		}
		if call(h, method, path, fixture()).Code != 500 {
			t.Fatal(method)
		}
	}
	if call(h, "POST", "/tickets", fixture()).Code != 500 {
		t.Fatal("closed create")
	}
	if call(h, "GET", "/tickets", nil).Code != 500 {
		t.Fatal("closed list")
	}
	if _, err := Open(filepath.Join(t.TempDir(), "missing", "db")); err == nil {
		t.Fatal("missing directory accepted")
	}
}
