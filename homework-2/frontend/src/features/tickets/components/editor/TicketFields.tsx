import { useState } from "react";
import { label } from "../../../../shared/lib/format";
import { categories, priorities, statuses } from "../../model/constants";
import type { DraftFieldsProps } from "./types";

export default function TicketFields({ draft, onChange }: DraftFieldsProps) {
  const [tagText, setTagText] = useState(draft.tags.join(", "));

  return (
    <>
      <label>
        Subject
        <input
          required
          maxLength={200}
          value={draft.subject}
          onChange={(event) => onChange({ subject: event.target.value })}
        />
      </label>
      <label>
        Description
        <textarea
          required
          minLength={10}
          maxLength={2000}
          rows={4}
          value={draft.description}
          onChange={(event) => onChange({ description: event.target.value })}
        />
      </label>
      <div className="two">
        <label>
          Ticket category
          <select
            value={draft.category}
            onChange={(event) => onChange({ category: event.target.value })}
          >
            {categories.map((value) => (
              <option key={value} value={value}>
                {label(value)}
              </option>
            ))}
          </select>
        </label>
        <label>
          Ticket priority
          <select
            value={draft.priority}
            onChange={(event) => onChange({ priority: event.target.value })}
          >
            {priorities.map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </label>
      </div>
      <label>
        Ticket status
        <select
          value={draft.status}
          onChange={(event) => onChange({ status: event.target.value })}
        >
          {statuses.map((value) => (
            <option key={value} value={value}>
              {label(value)}
            </option>
          ))}
        </select>
      </label>
      <label>
        Assigned to
        <input
          value={draft.assigned_to ?? ""}
          onChange={(event) =>
            onChange({ assigned_to: event.target.value || null })
          }
        />
      </label>
      <label>
        Tags (comma separated)
        <input
          value={tagText}
          onChange={(event) => {
            setTagText(event.target.value);
            onChange({
              tags: event.target.value
                .split(",")
                .map((value) => value.trim())
                .filter(Boolean),
            });
          }}
        />
      </label>
    </>
  );
}
