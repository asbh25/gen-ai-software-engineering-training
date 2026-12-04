package support

import (
	"net/mail"
	"strings"
	"time"
	"unicode/utf8"
)

var Categories = []string{"account_access", "technical_issue", "billing_question", "feature_request", "bug_report", "other"}
var Priorities = []string{"urgent", "high", "medium", "low"}
var Statuses = []string{"new", "in_progress", "waiting_customer", "resolved", "closed"}

type Metadata struct {
	Source     string `json:"source" xml:"source"`
	Browser    string `json:"browser" xml:"browser"`
	DeviceType string `json:"device_type" xml:"device_type"`
}
type Input struct {
	CustomerID    string   `json:"customer_id" xml:"customer_id"`
	CustomerEmail string   `json:"customer_email" xml:"customer_email"`
	CustomerName  string   `json:"customer_name" xml:"customer_name"`
	Subject       string   `json:"subject" xml:"subject"`
	Description   string   `json:"description" xml:"description"`
	Category      string   `json:"category" xml:"category"`
	Priority      string   `json:"priority" xml:"priority"`
	Status        string   `json:"status" xml:"status"`
	AssignedTo    *string  `json:"assigned_to" xml:"assigned_to"`
	Tags          []string `json:"tags" xml:"tags>tag"`
	Metadata      Metadata `json:"metadata" xml:"metadata"`
	AutoClassify  bool     `json:"auto_classify" xml:"auto_classify"`
}
type Classification struct {
	Category    string   `json:"category"`
	Priority    string   `json:"priority"`
	Confidence  float64  `json:"confidence"`
	Reasoning   string   `json:"reasoning"`
	Keywords    []string `json:"keywords"`
	RuleVersion string   `json:"rule_version"`
}
type Decision struct {
	At               time.Time      `json:"at"`
	Trigger          string         `json:"trigger"`
	PreviousCategory string         `json:"previous_category"`
	PreviousPriority string         `json:"previous_priority"`
	Result           Classification `json:"result"`
}
type Ticket struct {
	Input
	ID             string          `json:"id"`
	CreatedAt      time.Time       `json:"created_at"`
	UpdatedAt      time.Time       `json:"updated_at"`
	ResolvedAt     *time.Time      `json:"resolved_at"`
	Classification *Classification `json:"classification"`
	ManualOverride bool            `json:"manual_override"`
	Decisions      []Decision      `json:"decisions"`
}

func contains(options []string, value string) bool {
	for _, option := range options {
		if value == option {
			return true
		}
	}
	return false
}
func (in *Input) Normalize() {
	in.CustomerID = strings.TrimSpace(in.CustomerID)
	in.CustomerName = strings.TrimSpace(in.CustomerName)
	in.CustomerEmail = strings.TrimSpace(in.CustomerEmail)
	in.Subject = strings.TrimSpace(in.Subject)
	if in.Category == "" {
		in.Category = "other"
	}
	if in.Priority == "" {
		in.Priority = "medium"
	}
	if in.Status == "" {
		in.Status = "new"
	}
	if in.Metadata.Source == "" {
		in.Metadata.Source = "api"
	}
	if in.Tags == nil {
		in.Tags = []string{}
	}
}
func (in Input) Validate() map[string]string {
	errors := map[string]string{}
	if in.CustomerID == "" {
		errors["customer_id"] = "required"
	}
	if in.CustomerName == "" {
		errors["customer_name"] = "required"
	}
	address, err := mail.ParseAddress(in.CustomerEmail)
	if err != nil || address.Address != in.CustomerEmail {
		errors["customer_email"] = "must be a plain email address"
	}
	if n := utf8.RuneCountInString(in.Subject); n < 1 || n > 200 {
		errors["subject"] = "must contain 1–200 characters"
	}
	if n := utf8.RuneCountInString(in.Description); n < 10 || n > 2000 {
		errors["description"] = "must contain 10–2000 characters"
	}
	if !contains(Categories, in.Category) {
		errors["category"] = "invalid category"
	}
	if !contains(Priorities, in.Priority) {
		errors["priority"] = "invalid priority"
	}
	if !contains(Statuses, in.Status) {
		errors["status"] = "invalid status"
	}
	if !contains([]string{"web_form", "email", "api", "chat", "phone"}, in.Metadata.Source) {
		errors["metadata.source"] = "invalid source"
	}
	if in.Metadata.DeviceType != "" && !contains([]string{"desktop", "mobile", "tablet"}, in.Metadata.DeviceType) {
		errors["metadata.device_type"] = "invalid device type"
	}
	return errors
}
