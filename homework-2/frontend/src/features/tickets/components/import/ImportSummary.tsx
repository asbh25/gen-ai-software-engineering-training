import type { Summary } from "../../model/types";

export default function ImportSummary({ summary }: { summary: Summary }) {
  return (
    <div className="import-summary" role="status">
      <b>
        {summary.total} total · {summary.successful} imported · {summary.failed}{" "}
        failed
      </b>
      {summary.errors.map((failure) => (
        <p key={failure.record}>
          Record {failure.record}: {failure.error}{" "}
          {failure.fields ? JSON.stringify(failure.fields) : ""}
        </p>
      ))}
    </div>
  );
}
