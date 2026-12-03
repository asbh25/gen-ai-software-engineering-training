import type { Ticket } from "../../model/types";
import TicketCard from "./TicketCard";

type Props = {
  tickets: Ticket[];
  selectedId?: string;
  busy: boolean;
  loading: boolean;
  onSelect: (ticket: Ticket) => Promise<void>;
};

export default function TicketList({
  tickets,
  selectedId,
  busy,
  loading,
  onSelect,
}: Props) {
  if (loading) return <p className="empty">Loading conversations…</p>;
  if (!tickets.length)
    return (
      <div className="empty">
        <h3>A clear inbox.</h3>
        <p>Create a ticket or import your first conversations.</p>
      </div>
    );

  return (
    <div className="ticket-list">
      {tickets.map((ticket) => (
        <TicketCard
          key={ticket.id}
          ticket={ticket}
          selected={selectedId === ticket.id}
          busy={busy}
          onSelect={onSelect}
        />
      ))}
    </div>
  );
}
