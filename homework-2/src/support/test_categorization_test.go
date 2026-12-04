package support

import (
	"testing"
)

func TestCategorization(t *testing.T) {
	cases := []struct{ subject, category, priority string }{
		{"Password and 2FA problem", "account_access", "medium"}, {"Important refund invoice", "billing_question", "high"}, {"Crash with steps to reproduce", "bug_report", "medium"}, {"An error crashes the app", "technical_issue", "medium"}, {"Feature suggestion", "feature_request", "low"}, {"Hello team", "other", "medium"}, {"Critical minor security error", "technical_issue", "urgent"}, {"ASAP cosmetic error", "technical_issue", "high"}, {"Minor cosmetic issue", "other", "low"}, {"I can't access login", "account_access", "urgent"},
	}
	for _, tc := range cases {
		t.Run(tc.subject, func(t *testing.T) {
			in := fixture()
			in.Subject = tc.subject
			in.Description = "Please assist with this request."
			c := Classify(in)
			if c.Category != tc.category || c.Priority != tc.priority || c.Confidence < 0 || c.Confidence > 1 || c.Reasoning == "" {
				t.Fatal(c)
			}
			again := Classify(in)
			if again.Category != c.Category || again.Priority != c.Priority {
				t.Fatal("nondeterministic")
			}
		})
	}
}
func TestOverrideAndResolution(t *testing.T) {
	s := testStore(t)
	in := fixture()
	in.AutoClassify = true
	t1 := createTicket(t, s, in)
	if t1.Classification == nil {
		t.Fatal("not classified")
	}
	in = t1.Input
	in.Category = "billing_question"
	in.Priority = "low"
	in.Status = "resolved"
	t2, err := s.Update(t1.ID, in)
	if err != nil || !t2.ManualOverride || t2.ResolvedAt == nil || len(t2.Decisions) != 2 {
		t.Fatal(t2, err)
	}
	t3, err := s.Update(t1.ID, in)
	if err != nil || !t3.ManualOverride || !t3.ResolvedAt.Equal(*t2.ResolvedAt) || len(t3.Decisions) != 2 {
		t.Fatal(t3, err)
	}
	in.Status = "in_progress"
	t4, err := s.Update(t1.ID, in)
	if err != nil || t4.ResolvedAt != nil || !t4.CreatedAt.Equal(t1.CreatedAt) || !t4.UpdatedAt.After(t1.UpdatedAt) {
		t.Fatal(t4, err)
	}
	t5, err := s.AutoClassify(t1.ID)
	if err != nil || t5.ManualOverride || t5.Category != "account_access" || len(t5.Decisions) != 3 {
		t.Fatal(t5, err)
	}
	in.Status = "closed"
	t6 := createTicket(t, s, in)
	if t6.ResolvedAt == nil {
		t.Fatal("closed ticket lacks timestamp")
	}
}
