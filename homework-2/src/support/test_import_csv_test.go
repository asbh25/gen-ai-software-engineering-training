package support

import (
	"strings"
	"testing"
)

const csvHeader = "customer_id,customer_email,customer_name,subject,description\n"

func TestImportCSV(t *testing.T) {
	cases := []struct {
		name, body string
		valid      bool
		count      int
	}{
		{"valid", csvHeader + "c,a@example.com,Ada,Help,Please assist me\n", true, 1},
		{"quoted newline", csvHeader + "c,a@example.com,Ada,\"Help, please\",\"Please assist\nme today\"\n", true, 1},
		{"missing header", "subject\nhelp\n", false, 0},
		{"malformed quote", csvHeader + "\"bad\n", false, 0},
		{"field count", csvHeader + "a,b\n", false, 0},
		{"invalid record", csvHeader + "c,bad,Ada,Help,Please assist me\n", true, 1},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			records, err := ParseImport("csv", []byte(tc.body))
			if (err == nil) != tc.valid {
				t.Fatal(err)
			}
			if tc.valid {
				if len(records) != tc.count {
					t.Fatal(len(records))
				}
				summary := testStore(t).Import(records, false)
				if tc.name == "invalid record" && summary.Failed != 1 {
					t.Fatal(summary)
				}
			}
		})
	}
}
func TestCSVNestedAndInvalidCells(t *testing.T) {
	header := strings.TrimSuffix(csvHeader, "\n") + ",tags,metadata.source,metadata.browser,metadata.device_type,auto_classify,assigned_to\n"
	for _, tail := range []string{`"[""vip""]",email,Firefox,mobile,true,agent`, `bad,email,Firefox,mobile,true,agent`, `[],email,Firefox,mobile,bad,agent`} {
		records, err := ParseImport("csv", []byte(header+"c,a@example.com,Ada,Login,Please help login,"+tail+"\n"))
		if err != nil {
			t.Fatal(err)
		}
		summary := testStore(t).Import(records, false)
		if strings.HasPrefix(tail, `"[`) {
			if summary.Successful != 1 {
				t.Fatal(summary)
			}
		} else if summary.Failed != 1 {
			t.Fatal(summary)
		}
	}
	for _, body := range []string{"", "subject,subject\n", "unexpected\n"} {
		if _, err := ParseImport("csv", []byte(body)); err == nil {
			t.Fatal("accepted bad header")
		}
	}
}
