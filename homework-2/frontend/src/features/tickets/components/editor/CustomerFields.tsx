import type { DraftFieldsProps } from "./types";

export default function CustomerFields({ draft, onChange }: DraftFieldsProps) {
  return (
    <>
      <label>
        Customer ID
        <input
          required
          value={draft.customer_id}
          onChange={(event) => onChange({ customer_id: event.target.value })}
        />
      </label>
      <label>
        Customer name
        <input
          required
          value={draft.customer_name}
          onChange={(event) => onChange({ customer_name: event.target.value })}
        />
      </label>
      <label>
        Email
        <input
          type="email"
          required
          value={draft.customer_email}
          onChange={(event) => onChange({ customer_email: event.target.value })}
        />
      </label>
    </>
  );
}
