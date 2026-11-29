package support

import (
	"testing"
)

func TestImportXML(t *testing.T) {
	cases := []struct {
		name, body string
		valid      bool
	}{
		{"valid", "<tickets><ticket><customer_id>c</customer_id><customer_email>a@example.com</customer_email><customer_name>Ada</customer_name><subject>Help &amp; support</subject><description>Please assist me</description><tags><tag>vip</tag></tags></ticket></tickets>", true},
		{"empty", "<tickets/>", true}, {"truncated", "<tickets><ticket>", false}, {"wrong root", "<wrong/>", false}, {"DTD", `<!DOCTYPE tickets [<!ENTITY x SYSTEM "file:///etc/passwd">]><tickets/>`, false},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			records, err := ParseImport("xml", []byte(tc.body))
			if (err == nil) != tc.valid {
				t.Fatal(err)
			}
			if tc.valid {
				summary := testStore(t).Import(records, false)
				if summary.Failed != 0 {
					t.Fatal(summary)
				}
			}
		})
	}
}
func TestXMLTrailingContent(t *testing.T) {
	for _, body := range []string{"<tickets/><tickets/>", "<tickets/>junk", "<tickets/><", `<!ENTITY bad "value"><tickets/>`} {
		if _, err := ParseImport("xml", []byte(body)); err == nil {
			t.Fatal("trailing or entity accepted")
		}
	}
	if _, err := ParseImport("xml", []byte("<tickets/> \n")); err != nil {
		t.Fatal(err)
	}
}
