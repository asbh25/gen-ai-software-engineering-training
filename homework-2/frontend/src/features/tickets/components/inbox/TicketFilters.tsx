import { label } from "../../../../shared/lib/format";
import { categories, priorities, statuses } from "../../model/constants";
import type { TicketFilters as Filters } from "../../model/types";

type Props = {
  filters: Filters;
  busy: boolean;
  onChange: (filters: Filters) => void;
  onApply: () => Promise<void>;
};

export default function TicketFilters({
  filters,
  busy,
  onChange,
  onApply,
}: Props) {
  return (
    <form
      className="filters"
      onSubmit={(event) => {
        event.preventDefault();
        void onApply();
      }}
    >
      <label>
        Category
        <select
          value={filters.category}
          onChange={(event) =>
            onChange({ ...filters, category: event.target.value })
          }
        >
          <option value="">All categories</option>
          {categories.map((value) => (
            <option key={value} value={value}>
              {label(value)}
            </option>
          ))}
        </select>
      </label>
      <label>
        Priority
        <select
          value={filters.priority}
          onChange={(event) =>
            onChange({ ...filters, priority: event.target.value })
          }
        >
          <option value="">All priorities</option>
          {priorities.map((value) => (
            <option key={value}>{value}</option>
          ))}
        </select>
      </label>
      <label>
        Status
        <select
          value={filters.status}
          onChange={(event) =>
            onChange({ ...filters, status: event.target.value })
          }
        >
          <option value="">All statuses</option>
          {statuses.map((value) => (
            <option key={value} value={value}>
              {label(value)}
            </option>
          ))}
        </select>
      </label>
      <button disabled={busy}>Apply filters</button>
    </form>
  );
}
