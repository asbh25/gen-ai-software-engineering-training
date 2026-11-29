package support

import (
	"fmt"
	"regexp"
	"strings"
)

// Matching is case-insensitive with word boundaries, avoiding e.g. "login" in "blogins".
func matches(text, keyword string) bool {
	return regexp.MustCompile(`\b` + regexp.QuoteMeta(keyword) + `\b`).MatchString(text)
}
func Classify(in Input) Classification {
	text := strings.ToLower(in.Subject + " " + in.Description)
	result := Classification{Category: "other", Priority: "medium", Confidence: 0.3, Keywords: []string{}, RuleVersion: "rules-v1"}
	groups := []struct {
		category string
		words    []string
	}{
		{"account_access", []string{"login", "password", "2fa", "can't access"}},
		{"billing_question", []string{"payment", "invoice", "refund", "billing"}},
		{"bug_report", []string{"steps to reproduce", "reproduction steps", "reproducible"}},
		{"technical_issue", []string{"bug", "error", "crash", "crashes", "production down"}},
		{"feature_request", []string{"feature", "enhancement", "suggestion"}},
	}
	for _, group := range groups {
		for _, word := range group.words {
			if matches(text, word) {
				if result.Category == "other" {
					result.Category = group.category
				}
				result.Keywords = append(result.Keywords, word)
			}
		}
	}
	selected := false
	for _, group := range []struct {
		priority string
		words    []string
	}{
		{"urgent", []string{"can't access", "critical", "production down", "security"}},
		{"high", []string{"important", "blocking", "asap"}},
		{"low", []string{"minor", "cosmetic", "suggestion"}},
	} {
		for _, word := range group.words {
			if matches(text, word) {
				if !selected {
					result.Priority = group.priority
					selected = true
				}
				if !contains(result.Keywords, word) {
					result.Keywords = append(result.Keywords, word)
				}
			}
		}
	}
	if result.Category != "other" {
		result.Confidence = 0.8
	}
	result.Reasoning = fmt.Sprintf("rules-v1: category %s by first matching category group; priority %s by urgent > high > low > medium. Confidence is a rule score, not a probability.", result.Category, result.Priority)
	return result
}
func applyClassification(t *Ticket, trigger string) {
	result := Classify(t.Input)
	t.Decisions = append(t.Decisions, Decision{At: t.UpdatedAt, Trigger: trigger, PreviousCategory: t.Category, PreviousPriority: t.Priority, Result: result})
	t.Category, t.Priority, t.Classification = result.Category, result.Priority, &result
	t.ManualOverride = false
}
