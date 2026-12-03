import { useState } from "react";
import type { ImportFormat, Summary } from "../../model/types";
import ImportSummary from "./ImportSummary";

type Props = {
  busy: boolean;
  summary: Summary | null;
  onImport: (
    file: File | undefined,
    format: ImportFormat,
    autoClassify: boolean,
  ) => Promise<void>;
  onFileChange: () => void;
};

export default function TicketImport({
  busy,
  summary,
  onImport,
  onFileChange,
}: Props) {
  const [file, setFile] = useState<File>();
  const [format, setFormat] = useState<ImportFormat>("csv");
  const [autoClassify, setAutoClassify] = useState(true);

  return (
    <section className="panel import">
      <div>
        <p className="eyebrow">BRING YOUR BACKLOG</p>
        <h2>Every format. One inbox.</h2>
        <p className="muted">
          CSV, JSON, or XML · Up to 1,000 records / 2 MiB.
        </p>
      </div>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void onImport(file, format, autoClassify);
        }}
      >
        <label>
          File format
          <select
            value={format}
            onChange={(event) => setFormat(event.target.value as ImportFormat)}
          >
            <option value="csv">CSV</option>
            <option value="json">JSON</option>
            <option value="xml">XML</option>
          </select>
        </label>
        <label>
          Ticket file
          <input
            type="file"
            accept=".csv,.json,.xml"
            onChange={(event) => {
              setFile(event.target.files?.[0]);
              onFileChange();
            }}
          />
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={autoClassify}
            onChange={(event) => setAutoClassify(event.target.checked)}
          />{" "}
          Auto-classify import
        </label>
        <button disabled={busy}>Import tickets ↗</button>
      </form>
      {summary && <ImportSummary summary={summary} />}
    </section>
  );
}
