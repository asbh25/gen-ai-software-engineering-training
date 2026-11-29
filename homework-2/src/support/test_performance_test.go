package support

import (
	"encoding/json"
	"fmt"
	"strings"
	"testing"
)

func BenchmarkTicketCreate(b *testing.B) {
	s := testStore(b)
	in := fixture()
	b.ResetTimer()
	for i := 0; i < b.N; i++ {
		if _, err := s.Create(in); err != nil {
			b.Fatal(err)
		}
	}
}
func BenchmarkTicketRead(b *testing.B) {
	s := testStore(b)
	t := createTicket(b, s, fixture())
	b.ResetTimer()
	for i := 0; i < b.N; i++ {
		if _, err := s.Get(t.ID); err != nil {
			b.Fatal(err)
		}
	}
}
func BenchmarkFilteredList(b *testing.B) {
	s := testStore(b)
	for i := 0; i < 100; i++ {
		createTicket(b, s, fixture())
	}
	b.ResetTimer()
	for i := 0; i < b.N; i++ {
		list, err := s.List(map[string]string{"category": "other"})
		if err != nil || len(list) != 100 {
			b.Fatal(err)
		}
	}
}
func BenchmarkImportJSON(b *testing.B) {
	in := make([]Input, 100)
	for i := range in {
		in[i] = fixture()
	}
	body, _ := json.Marshal(in)
	b.ResetTimer()
	for i := 0; i < b.N; i++ {
		if _, err := ParseImport("json", body); err != nil {
			b.Fatal(err)
		}
	}
}
func BenchmarkImportCSV(b *testing.B) {
	body := []byte(csvHeader + strings.Repeat("c,a@example.com,Ada,Help,Please assist me\n", 100))
	b.ResetTimer()
	for i := 0; i < b.N; i++ {
		if _, err := ParseImport("csv", body); err != nil {
			b.Fatal(err)
		}
	}
}
func BenchmarkImportXML(b *testing.B) {
	body := []byte("<tickets>" + strings.Repeat("<ticket><subject>Help</subject><description>Please assist me</description></ticket>", 100) + "</tickets>")
	b.ResetTimer()
	for i := 0; i < b.N; i++ {
		if _, err := ParseImport("xml", body); err != nil {
			b.Fatal(err)
		}
	}
}
func TestPerformanceDatasets(t *testing.T) {
	for _, count := range []int{1, 20, 50, 100, 1000} {
		t.Run(fmt.Sprint(count), func(t *testing.T) {
			inputs := make([]Input, count)
			for i := range inputs {
				inputs[i] = fixture()
			}
			data, _ := json.Marshal(inputs)
			records, err := ParseImport("json", data)
			if err != nil || len(records) != count {
				t.Fatal(count, err)
			}
		})
	}
}
