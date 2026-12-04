import { blank, toDraft } from "../../model/draft";
import type { Draft, Ticket } from "../../model/types";
import TicketDetails from "../details/TicketDetails";
import TicketForm from "./TicketForm";

type Props = {
  ticket: Ticket | null;
  editing: boolean;
  busy: boolean;
  onSave: (draft: Draft) => Promise<void>;
  onEdit: () => void;
  onCancel: () => void;
  onClassify: (ticket: Ticket) => Promise<void>;
  onDelete: (ticket: Ticket) => Promise<void>;
};

export default function TicketEditor({
  ticket,
  editing,
  busy,
  onSave,
  onEdit,
  onCancel,
  onClassify,
  onDelete,
}: Props) {
  return (
    <section className="panel detail" aria-label="Ticket workspace">
      {editing ? (
        <TicketForm
          key={ticket?.id ?? "new"}
          initialDraft={ticket ? toDraft(ticket) : blank()}
          existing={ticket !== null}
          busy={busy}
          onSave={onSave}
          onCancel={onCancel}
        />
      ) : ticket ? (
        <TicketDetails
          ticket={ticket}
          busy={busy}
          onEdit={onEdit}
          onClassify={() => void onClassify(ticket)}
          onDelete={() => void onDelete(ticket)}
        />
      ) : (
        <div className="empty detail-empty">
          <div className="symbol">↗</div>
          <h2>
            Make room for
            <br />
            the next resolution.
          </h2>
          <p>
            Select a conversation to see the details,
            <br />
            or start with a new ticket.
          </p>
        </div>
      )}
    </section>
  );
}
