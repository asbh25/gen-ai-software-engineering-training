import { label } from "../../../../shared/lib/format";
import type { Classification } from "../../model/types";

type Props = { result: Classification; manualOverride: boolean };

export default function ClassificationResult({
  result,
  manualOverride,
}: Props) {
  return (
    <div className="classification">
      <p className="eyebrow">LAST AUTOMATIC CLASSIFICATION</p>
      <h3>
        {label(result.category)} · {result.priority}
      </h3>
      <strong>{Math.round(result.confidence * 100)}% rule confidence</strong>
      <p>{result.reasoning}</p>
      <p>Keywords: {result.keywords.join(", ") || "None"}</p>
      {manualOverride && (
        <p>
          <b>Manual override active.</b> The current values above differ from
          the last automatic result.
        </p>
      )}
    </div>
  );
}
