package support

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"mime/multipart"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"testing"
)

func importCall(h http.Handler, format, body, auto string) *httptest.ResponseRecorder {
	var buffer bytes.Buffer
	writer := multipart.NewWriter(&buffer)
	part, _ := writer.CreateFormFile("file", "tickets."+format)
	io.WriteString(part, body)
	writer.Close()
	r := httptest.NewRequest("POST", "/tickets/import?format="+format+"&auto_classify="+auto, &buffer)
	r.Header.Set("Content-Type", writer.FormDataContentType())
	w := httptest.NewRecorder()
	h.ServeHTTP(w, r)
	return w
}
func TestIntegration(t *testing.T) {
	t.Run("lifecycle", func(t *testing.T) {
		s := testStore(t)
		h := NewHandler(s)
		w := call(h, "POST", "/tickets", fixture())
		var ticket Ticket
		json.Unmarshal(w.Body.Bytes(), &ticket)
		in := ticket.Input
		for _, status := range []string{"in_progress", "waiting_customer", "resolved", "closed"} {
			in.Status = status
			w = call(h, "PUT", "/tickets/"+ticket.ID, in)
			if w.Code != 200 {
				t.Fatal(w.Body)
			}
		}
		if call(h, "DELETE", "/tickets/"+ticket.ID, nil).Code != 204 || call(h, "GET", "/tickets/"+ticket.ID, nil).Code != 404 {
			t.Fatal("lifecycle")
		}
	})
	t.Run("classified import", func(t *testing.T) {
		s := testStore(t)
		h := NewHandler(s)
		body, _ := json.Marshal([]Input{fixture(), {}})
		w := importCall(h, "json", string(body), "true")
		var summary ImportSummary
		json.Unmarshal(w.Body.Bytes(), &summary)
		if w.Code != 200 || summary.Total != 2 || summary.Successful != 1 || summary.Failed != 1 || len(summary.Errors[0].Fields) == 0 {
			t.Fatal(w.Code, w.Body)
		}
		ticket, err := s.Get(summary.IDs[0])
		if err != nil || ticket.Classification == nil || ticket.Category != "account_access" {
			t.Fatal(ticket, err)
		}
	})
	t.Run("concurrent operations", func(t *testing.T) {
		s := testStore(t)
		server := httptest.NewServer(NewHandler(s))
		defer server.Close()
		var wg sync.WaitGroup
		failures := make(chan string, 24)
		for i := 0; i < 24; i++ {
			wg.Add(1)
			go func(i int) {
				defer wg.Done()
				in := fixture()
				in.CustomerID = fmt.Sprintf("c-%d", i)
				body, _ := json.Marshal(in)
				response, err := http.Post(server.URL+"/tickets", "application/json", bytes.NewReader(body))
				if err != nil {
					failures <- err.Error()
					return
				}
				defer response.Body.Close()
				if response.StatusCode != 201 {
					failures <- fmt.Sprint(response.StatusCode)
				}
			}(i)
		}
		wg.Wait()
		close(failures)
		for failure := range failures {
			t.Error(failure)
		}
		tickets, err := s.List(nil)
		if err != nil || len(tickets) != 24 {
			t.Fatal(len(tickets), err)
		}
	})
	t.Run("combined filters", func(t *testing.T) {
		s := testStore(t)
		h := NewHandler(s)
		in := fixture()
		in.Category = "billing_question"
		in.Priority = "urgent"
		createTicket(t, s, in)
		in.Priority = "low"
		createTicket(t, s, in)
		createTicket(t, s, fixture())
		w := call(h, "GET", "/tickets?category=billing_question&priority=urgent", nil)
		var list []Ticket
		json.Unmarshal(w.Body.Bytes(), &list)
		if len(list) != 1 || list[0].Priority != "urgent" {
			t.Fatal(w.Body)
		}
	})
	t.Run("restart durability", func(t *testing.T) {
		path := filepath.Join(t.TempDir(), "db")
		s, err := Open(path)
		if err != nil {
			t.Fatal(err)
		}
		ticket := createTicket(t, s, fixture())
		classified, err := s.AutoClassify(ticket.ID)
		if err != nil {
			t.Fatal(err)
		}
		s.Close()
		s, err = Open(path)
		if err != nil {
			t.Fatal(err)
		}
		defer s.Close()
		restored, err := s.Get(ticket.ID)
		if err != nil || restored.Classification == nil || restored.Category != classified.Category || len(restored.Decisions) != 1 {
			t.Fatal(restored, err)
		}
	})
}
func TestImportHTTPFailures(t *testing.T) {
	s := testStore(t)
	h := NewHandler(s)
	for _, format := range []string{"csv", "json", "xml"} {
		w := importCall(h, format, "broken", "false")
		if w.Code != 400 {
			t.Fatal(format, w.Code, w.Body)
		}
	}
	if importCall(h, "yaml", "anything", "false").Code != 415 {
		t.Fatal("format")
	}
	if importCall(h, "json", "[]", "bad").Code != 400 {
		t.Fatal("flag")
	}
	for _, body := range []string{"", strings.Repeat("x", MaxUpload+1)} {
		w := httptest.NewRecorder()
		r := httptest.NewRequest("POST", "/tickets/import?format=json", strings.NewReader(body))
		r.Header.Set("Content-Type", "multipart/form-data; boundary=invalid")
		h.ServeHTTP(w, r)
		if w.Code != 400 && w.Code != 413 {
			t.Fatal(w.Code)
		}
	}
	var buffer bytes.Buffer
	writer := multipart.NewWriter(&buffer)
	writer.WriteField("other", "value")
	writer.Close()
	r := httptest.NewRequest("POST", "/tickets/import?format=json", &buffer)
	r.Header.Set("Content-Type", writer.FormDataContentType())
	w := httptest.NewRecorder()
	h.ServeHTTP(w, r)
	if w.Code != 400 {
		t.Fatal(w.Code)
	}
	if importCall(h, "json", strings.Repeat("x", MaxUpload+1), "false").Code != 413 {
		t.Fatal("upload size")
	}
	list, _ := s.List(nil)
	if len(list) != 0 {
		t.Fatal("malformed files wrote tickets")
	}
}

func TestDeliveredSamples(t *testing.T) {
	for format, count := range map[string]int{"csv": 50, "json": 20, "xml": 30} {
		t.Run(format, func(t *testing.T) {
			data, err := os.ReadFile("../../demo/sample_tickets." + format)
			if err != nil {
				t.Fatal(err)
			}
			s := testStore(t)
			w := importCall(NewHandler(s), format, string(data), "true")
			var summary ImportSummary
			json.Unmarshal(w.Body.Bytes(), &summary)
			if w.Code != 200 || summary.Total != count || summary.Successful != count || summary.Failed != 0 {
				t.Fatal(w.Code, w.Body)
			}
			tickets, err := s.List(nil)
			if err != nil || len(tickets) != count {
				t.Fatal(len(tickets), err)
			}
			for _, ticket := range tickets {
				if ticket.Classification == nil || len(ticket.Tags) != 2 || ticket.Metadata.Browser != "Firefox" {
					t.Fatal(ticket)
				}
			}
		})
	}
}
