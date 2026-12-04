package support

import (
	"bytes"
	"encoding/csv"
	"encoding/json"
	"encoding/xml"
	"errors"
	"fmt"
	"io"
	"strconv"
	"strings"
)

const MaxRecords = 1000

type Record struct {
	Input Input
	Err   error
}
type ImportFailure struct {
	Record int               `json:"record"`
	Error  string            `json:"error"`
	Fields map[string]string `json:"fields,omitempty"`
}
type ImportSummary struct {
	Total      int             `json:"total"`
	Successful int             `json:"successful"`
	Failed     int             `json:"failed"`
	IDs        []string        `json:"ids"`
	Errors     []ImportFailure `json:"errors"`
}

func decodeJSON(data []byte, target any) error {
	decoder := json.NewDecoder(bytes.NewReader(data))
	decoder.DisallowUnknownFields()
	if err := decoder.Decode(target); err != nil {
		return err
	}
	var extra any
	if err := decoder.Decode(&extra); err != io.EOF {
		return errors.New("expected exactly one JSON value")
	}
	return nil
}
func ParseImport(format string, data []byte) ([]Record, error) {
	records := []Record{}
	switch format {
	case "json":
		var raw []json.RawMessage
		if err := decodeJSON(data, &raw); err != nil {
			return nil, err
		}
		if raw == nil {
			return nil, errors.New("expected a JSON array")
		}
		for _, value := range raw {
			var in Input
			err := decodeJSON(value, &in)
			records = append(records, Record{in, err})
		}
	case "xml":
		if bytes.Contains(bytes.ToUpper(data), []byte("<!DOCTYPE")) || bytes.Contains(bytes.ToUpper(data), []byte("<!ENTITY")) {
			return nil, errors.New("DTD and entity declarations are not supported")
		}
		var document struct {
			XMLName xml.Name `xml:"tickets"`
			Tickets []Input  `xml:"ticket"`
		}
		decoder := xml.NewDecoder(bytes.NewReader(data))
		if err := decoder.Decode(&document); err != nil {
			return nil, err
		}
		for {
			token, err := decoder.Token()
			if err == io.EOF {
				break
			}
			if err != nil {
				return nil, err
			}
			if text, ok := token.(xml.CharData); !ok || strings.TrimSpace(string(text)) != "" {
				return nil, errors.New("unexpected data after XML document")
			}
		}
		for _, in := range document.Tickets {
			records = append(records, Record{Input: in})
		}
	case "csv":
		reader := csv.NewReader(bytes.NewReader(data))
		reader.TrimLeadingSpace = true
		header, err := reader.Read()
		if err != nil {
			return nil, fmt.Errorf("CSV header: %w", err)
		}
		seen := map[string]bool{}
		allowed := []string{"customer_id", "customer_email", "customer_name", "subject", "description", "category", "priority", "status", "assigned_to", "tags", "metadata.source", "metadata.browser", "metadata.device_type", "auto_classify"}
		for i, key := range header {
			key = strings.TrimPrefix(key, "\ufeff")
			header[i] = key
			if seen[key] || !contains(allowed, key) {
				return nil, fmt.Errorf("duplicate or unknown CSV column %q", key)
			}
			seen[key] = true
		}
		for _, key := range allowed[:5] {
			if !seen[key] {
				return nil, fmt.Errorf("missing CSV column %s", key)
			}
		}
		for {
			row, err := reader.Read()
			if err == io.EOF {
				break
			}
			if err != nil {
				return nil, err
			}
			raw := map[string]any{}
			metadata := map[string]string{}
			var recordErr error
			for i, key := range header {
				value := row[i]
				switch {
				case strings.HasPrefix(key, "metadata."):
					metadata[strings.TrimPrefix(key, "metadata.")] = value
				case key == "tags":
					var tags []string
					if value != "" {
						if err := json.Unmarshal([]byte(value), &tags); err != nil {
							recordErr = errors.New("tags must be a JSON string array")
						}
					}
					raw[key] = tags
				case key == "auto_classify":
					enabled := false
					if value != "" {
						var err error
						enabled, err = strconv.ParseBool(value)
						if err != nil {
							recordErr = errors.New("auto_classify must be true or false")
						}
					}
					raw[key] = enabled
				default:
					raw[key] = value
				}
			}
			raw["metadata"] = metadata
			body, _ := json.Marshal(raw)
			var in Input
			if err := json.Unmarshal(body, &in); err != nil {
				recordErr = err
			}
			records = append(records, Record{in, recordErr})
		}
	default:
		return nil, errors.New("unsupported format; use csv, json, or xml")
	}
	if len(records) > MaxRecords {
		return nil, fmt.Errorf("maximum %d records per file", MaxRecords)
	}
	return records, nil
}
func (s *Store) Import(records []Record, auto bool) ImportSummary {
	summary := ImportSummary{Total: len(records), IDs: []string{}, Errors: []ImportFailure{}}
	for index, record := range records {
		var ticket Ticket
		err := record.Err
		if err == nil {
			record.Input.AutoClassify = auto || record.Input.AutoClassify
			ticket, err = s.Create(record.Input)
		}
		if err != nil {
			failure := ImportFailure{Record: index + 1, Error: err.Error()}
			var fields ValidationError
			if errors.As(err, &fields) {
				failure.Fields = fields
			}
			summary.Errors = append(summary.Errors, failure)
			summary.Failed++
		} else {
			summary.Successful++
			summary.IDs = append(summary.IDs, ticket.ID)
		}
	}
	return summary
}
