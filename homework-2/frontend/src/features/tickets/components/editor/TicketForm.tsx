import { useState } from "react";
import type { Draft } from "../../model/types";
import CustomerFields from "./CustomerFields";
import TicketFields from "./TicketFields";
import MetadataFields from "./MetadataFields";

type Props = {
  initialDraft: Draft;
  existing: boolean;
  busy: boolean;
  onSave: (draft: Draft) => Promise<void>;
  onCancel: () => void;
};

export default function TicketForm({
  initialDraft,
  existing,
  busy,
  onSave,
  onCancel,
}: Props) {
  const [draft, setDraft] = useState(initialDraft);
  function patch(fields: Partial<Draft>) {
    setDraft((previous) => ({ ...previous, ...fields }));
  }

  return (
    <>
      <div className="section-head">
        <h2>{existing ? "Edit ticket" : "New ticket"}</h2>
        <button type="button" onClick={onCancel} disabled={busy}>
          Cancel
        </button>
      </div>
      <form
        className="editor"
        onSubmit={(event) => {
          event.preventDefault();
          void onSave(draft);
        }}
      >
        <CustomerFields draft={draft} onChange={patch} />
        <TicketFields draft={draft} onChange={patch} />
        <MetadataFields
          metadata={draft.metadata}
          onChange={(metadata) => patch({ metadata })}
        />
        {!existing && (
          <label className="check">
            <input
              type="checkbox"
              checked={draft.auto_classify}
              onChange={(event) =>
                patch({ auto_classify: event.target.checked })
              }
            />
            Classify automatically
          </label>
        )}
        <button className="primary" disabled={busy}>
          Save ticket
        </button>
      </form>
    </>
  );
}
