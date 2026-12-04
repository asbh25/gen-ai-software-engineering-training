package support

import (
	"strings"
	"testing"
)

func TestTicketModel(t *testing.T) {
	tests := []struct {
		name   string
		change func(*Input)
		field  string
	}{
		{"customer id", func(in *Input) { in.CustomerID = "" }, "customer_id"},
		{"customer name", func(in *Input) { in.CustomerName = "" }, "customer_name"},
		{"email", func(in *Input) { in.CustomerEmail = "Name <ada@example.com>" }, "customer_email"},
		{"subject", func(in *Input) { in.Subject = strings.Repeat("界", 201) }, "subject"},
		{"description", func(in *Input) { in.Description = "short" }, "description"},
		{"category", func(in *Input) { in.Category = "bad" }, "category"},
		{"priority", func(in *Input) { in.Priority = "bad" }, "priority"},
		{"status", func(in *Input) { in.Status = "bad" }, "status"},
		{"metadata", func(in *Input) { in.Metadata.Source = "bad"; in.Metadata.DeviceType = "bad" }, "metadata.source"},
	}
	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			in := fixture()
			tc.change(&in)
			in.Normalize()
			if in.Validate()[tc.field] == "" {
				t.Fatal("missing field error", tc.field)
			}
		})
	}
}
func TestLengthBoundariesAndDefaults(t *testing.T) {
	for _, size := range []int{0, 1, 200, 201} {
		in := fixture()
		in.Subject = strings.Repeat("界", size)
		in.Normalize()
		invalid := in.Validate()["subject"] != ""
		if invalid != (size == 0 || size == 201) {
			t.Fatal(size)
		}
	}
	for _, size := range []int{9, 10, 2000, 2001} {
		in := fixture()
		in.Description = strings.Repeat("界", size)
		in.Normalize()
		invalid := in.Validate()["description"] != ""
		if invalid != (size == 9 || size == 2001) {
			t.Fatal(size)
		}
	}
	in := fixture()
	in.Metadata = Metadata{}
	in.Normalize()
	if in.Category != "other" || in.Priority != "medium" || in.Status != "new" || in.Metadata.Source != "api" || in.Tags == nil || len(in.Validate()) != 0 {
		t.Fatal(in)
	}
}
