import type { Ticket } from "../../model/types";

export default function TicketStats({ tickets }: { tickets: Ticket[] }) {
  const attention = tickets.filter(
    (ticket) => ticket.priority === "urgent" || ticket.priority === "high",
  ).length;
  const resolved = tickets.filter(
    (ticket) => ticket.status === "resolved" || ticket.status === "closed",
  ).length;

  return (
    <div className="stats">
      <div>
        <span>IN THIS VIEW</span>
        <strong>{String(tickets.length).padStart(2, "0")}</strong>
      </div>
      <div>
        <span>NEEDS ATTENTION</span>
        <strong>{String(attention).padStart(2, "0")}</strong>
      </div>
      <div>
        <span>RESOLVED / CLOSED</span>
        <strong>{String(resolved).padStart(2, "0")}</strong>
      </div>
      <p>
        Less noise.
        <br />
        <b>More resolution.</b>
      </p>
    </div>
  );
}
