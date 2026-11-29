package support

import (
	"encoding/json"
	"strings"
	"testing"
)

func TestImportJSON(t *testing.T) {
	body, _ := json.Marshal([]Input{fixture()})
	cases := []struct {
		name, body string
		valid      bool
	}{
		{"valid", string(body), true}, {"empty", "[]", true}, {"malformed", "[", false}, {"object", "{}", false}, {"mixed", `[{},12]`, true},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			records, err := ParseImport("json", []byte(tc.body))
			if (err == nil) != tc.valid {
				t.Fatal(err)
			}
			if tc.valid {
				summary := testStore(t).Import(records, false)
				if tc.name == "mixed" && summary.Failed != 2 {
					t.Fatal(summary)
				}
			}
		})
	}
}
func TestImportLimits(t *testing.T) {
	for _, body := range []string{"null", "[] []", "[" + strings.Repeat("{},", 1000) + "{}]"} {
		if _, err := ParseImport("json", []byte(body)); err == nil {
			t.Fatal("accepted", len(body))
		}
	}
	if _, err := ParseImport("yaml", nil); err == nil {
		t.Fatal("yaml accepted")
	}
}
