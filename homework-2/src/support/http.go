package support

import (
	"encoding/json"
	"errors"
	"io"
	"log/slog"
	"net/http"
	"regexp"
	"strings"
)

const MaxUpload = 2 << 20

var validID = regexp.MustCompile(`^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$`)

func writeJSON(w http.ResponseWriter, status int, value any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(value)
}
func fail(w http.ResponseWriter, err error) {
	var fields ValidationError
	switch {
	case errors.Is(err, ErrNotFound):
		writeJSON(w, 404, map[string]any{"error": "ticket not found"})
	case errors.As(err, &fields):
		writeJSON(w, 400, map[string]any{"error": err.Error(), "fields": fields})
	default:
		slog.Error("storage failure", "error", err)
		writeJSON(w, 500, map[string]any{"error": "storage operation failed"})
	}
}
func NewHandler(s *Store) http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /health", func(w http.ResponseWriter, r *http.Request) { writeJSON(w, 200, map[string]string{"status": "ok"}) })
	mux.HandleFunc("GET /tickets", func(w http.ResponseWriter, r *http.Request) {
		filters := map[string]string{}
		for key, options := range map[string][]string{"category": Categories, "priority": Priorities, "status": Statuses} {
			value := r.URL.Query().Get(key)
			if value != "" && !contains(options, value) {
				writeJSON(w, 400, map[string]string{"error": "invalid " + key + " filter"})
				return
			}
			filters[key] = value
		}
		tickets, err := s.List(filters)
		if err != nil {
			fail(w, err)
			return
		}
		writeJSON(w, 200, tickets)
	})
	readInput := func(w http.ResponseWriter, r *http.Request) (Input, bool) {
		var in Input
		data, err := io.ReadAll(http.MaxBytesReader(w, r.Body, MaxUpload))
		if err != nil {
			writeJSON(w, 413, map[string]string{"error": "request exceeds 2 MiB"})
			return in, false
		}
		if err = decodeJSON(data, &in); err != nil {
			writeJSON(w, 400, map[string]string{"error": "invalid ticket JSON: " + err.Error()})
			return in, false
		}
		return in, true
	}
	mux.HandleFunc("POST /tickets", func(w http.ResponseWriter, r *http.Request) {
		in, ok := readInput(w, r)
		if !ok {
			return
		}
		ticket, err := s.Create(in)
		if err != nil {
			fail(w, err)
			return
		}
		w.Header().Set("Location", "/tickets/"+ticket.ID)
		writeJSON(w, 201, ticket)
	})
	mux.HandleFunc("GET /tickets/{id}", func(w http.ResponseWriter, r *http.Request) {
		t, err := s.Get(r.PathValue("id"))
		if err != nil {
			fail(w, err)
			return
		}
		writeJSON(w, 200, t)
	})
	mux.HandleFunc("PUT /tickets/{id}", func(w http.ResponseWriter, r *http.Request) {
		in, ok := readInput(w, r)
		if !ok {
			return
		}
		t, err := s.Update(r.PathValue("id"), in)
		if err != nil {
			fail(w, err)
			return
		}
		writeJSON(w, 200, t)
	})
	mux.HandleFunc("DELETE /tickets/{id}", func(w http.ResponseWriter, r *http.Request) {
		if err := s.Delete(r.PathValue("id")); err != nil {
			fail(w, err)
			return
		}
		w.WriteHeader(204)
	})
	mux.HandleFunc("POST /tickets/{id}/auto-classify", func(w http.ResponseWriter, r *http.Request) {
		t, err := s.AutoClassify(r.PathValue("id"))
		if err != nil {
			fail(w, err)
			return
		}
		slog.Info("classification decision", "ticket_id", t.ID, "category", t.Category, "priority", t.Priority, "rule_version", t.Classification.RuleVersion)
		writeJSON(w, 200, t.Classification)
	})
	mux.HandleFunc("POST /tickets/import", func(w http.ResponseWriter, r *http.Request) {
		format := r.URL.Query().Get("format")
		if !contains([]string{"csv", "json", "xml"}, format) {
			writeJSON(w, 415, map[string]string{"error": "format must be csv, json, or xml"})
			return
		}
		auto := r.URL.Query().Get("auto_classify")
		if auto != "" && auto != "true" && auto != "false" {
			writeJSON(w, 400, map[string]string{"error": "auto_classify must be true or false"})
			return
		}
		r.Body = http.MaxBytesReader(w, r.Body, MaxUpload)
		if err := r.ParseMultipartForm(MaxUpload); err != nil {
			status := 400
			var size *http.MaxBytesError
			if errors.As(err, &size) {
				status = 413
			}
			writeJSON(w, status, map[string]string{"error": "invalid multipart upload or file exceeds 2 MiB"})
			return
		}
		defer r.MultipartForm.RemoveAll()
		file, _, err := r.FormFile("file")
		if err != nil {
			writeJSON(w, 400, map[string]string{"error": "multipart field 'file' is required"})
			return
		}
		defer file.Close()
		data, err := io.ReadAll(file)
		if err != nil {
			writeJSON(w, 400, map[string]string{"error": "cannot read upload"})
			return
		}
		records, err := ParseImport(format, data)
		if err != nil {
			writeJSON(w, 400, map[string]string{"error": "invalid " + format + " file: " + err.Error()})
			return
		}
		writeJSON(w, 200, s.Import(records, auto == "true"))
	})
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("X-Content-Type-Options", "nosniff")
		segments := strings.Split(strings.Trim(r.URL.Path, "/"), "/")
		if len(segments) >= 2 && segments[0] == "tickets" && segments[1] != "import" && !validID.MatchString(segments[1]) {
			writeJSON(w, 400, map[string]string{"error": "invalid ticket UUID"})
			return
		}
		mux.ServeHTTP(w, r)
	})
}
