import { label } from "../../../../shared/lib/format";
import type { Ticket } from "../../model/types";
import ClassificationResult from "./ClassificationResult";

type Props = {
  ticket: Ticket;
  busy: boolean;
  onEdit: () => void;
  onClassify: () => void;
  onDelete: () => void;
};

export default function TicketDetails({
  ticket,
  busy,
  onEdit,
  onClassify,
  onDelete,
}: Props) {
  const result = ticket.classification;
  return (
    <>
      <div className="section-head">
        <h2>Conversation details</h2>
        <span className={`badge ${ticket.priority}`}>{ticket.priority}</span>
      </div>
      <h3 className="detail-title">{ticket.subject}</h3>
      <p className="description">{ticket.description}</p>
      <dl>
        <dt>Customer</dt>
        <dd>
          {ticket.customer_name} · {ticket.customer_email}
        </dd>
        <dt>Customer ID</dt>
        <dd>{ticket.customer_id}</dd>
        <dt>Category / status</dt>
        <dd>
          {label(ticket.category)} / {label(ticket.status)}
        </dd>
        <dt>Assignment / tags</dt>
        <dd>
          {ticket.assigned_to ?? "Unassigned"} /{" "}
          {ticket.tags.join(", ") || "No tags"}
        </dd>
        <dt>Metadata</dt>
        <dd>
          {ticket.metadata.source} ·{" "}
          {ticket.metadata.device_type || "No device"} ·{" "}
          {ticket.metadata.browser || "No browser"}
        </dd>
        <dt>Created / updated</dt>
        <dd>
          {new Date(ticket.created_at).toLocaleString()} /{" "}
          {new Date(ticket.updated_at).toLocaleString()}
        </dd>
        <dt>Resolved</dt>
        <dd>{ticket.resolved_at ?? "Not resolved"}</dd>
      </dl>
      {result && (
        <ClassificationResult
          result={result}
          manualOverride={ticket.manual_override}
        />
      )}
      <p className="muted">
        {ticket.decisions.length} recorded classification / override decisions
      </p>
      <div className="actions">
        <button disabled={busy} onClick={onEdit}>
          Edit ticket
        </button>
        <button disabled={busy} onClick={onClassify}>
          Auto-classify
        </button>
        <button className="danger" disabled={busy} onClick={onDelete}>
          Delete ticket
        </button>
      </div>
    </>
  );
}
