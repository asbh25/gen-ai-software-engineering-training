import { label } from "../../../../shared/lib/format";
import type { Ticket } from "../../model/types";

type Props = {
  ticket: Ticket;
  selected: boolean;
  busy: boolean;
  onSelect: (ticket: Ticket) => Promise<void>;
};

export default function TicketCard({
  ticket,
  selected,
  busy,
  onSelect,
}: Props) {
  return (
    <button
      className={`ticket${selected ? " selected" : ""}`}
      disabled={busy}
      onClick={() => void onSelect(ticket)}
    >
      <div className="ticket-top">
        <span className={`badge ${ticket.priority}`}>{ticket.priority}</span>
        <span className="ticket-date">
          {new Date(ticket.created_at).toLocaleDateString()}
        </span>
      </div>
      <h3>{ticket.subject}</h3>
      <p>{ticket.description}</p>
      <div className="ticket-bottom">
        <span>{ticket.customer_name}</span>
        <span>
          {label(ticket.category)} · {label(ticket.status)}
        </span>
      </div>
    </button>
  );
}
