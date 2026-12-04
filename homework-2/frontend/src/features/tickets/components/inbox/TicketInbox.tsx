import type { Ticket, TicketFilters as Filters } from "../../model/types";
import TicketFilters from "./TicketFilters";
import TicketList from "./TicketList";

type Props = {
  tickets: Ticket[];
  selectedId?: string;
  filters: Filters;
  busy: boolean;
  loading: boolean;
  onFiltersChange: (filters: Filters) => void;
  onApplyFilters: () => Promise<void>;
  onSelect: (ticket: Ticket) => Promise<void>;
};

export default function TicketInbox({
  tickets,
  selectedId,
  filters,
  busy,
  loading,
  onFiltersChange,
  onApplyFilters,
  onSelect,
}: Props) {
  return (
    <section className="panel inbox">
      <div className="section-head">
        <h2>Ticket inbox</h2>
        <span className="muted">LIVE WORKSPACE</span>
      </div>
      <TicketFilters
        filters={filters}
        busy={busy}
        onChange={onFiltersChange}
        onApply={onApplyFilters}
      />
      <TicketList
        tickets={tickets}
        selectedId={selectedId}
        busy={busy}
        loading={loading}
        onSelect={onSelect}
      />
    </section>
  );
}
