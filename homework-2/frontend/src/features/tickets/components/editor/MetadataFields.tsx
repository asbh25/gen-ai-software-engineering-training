import type { Draft } from "../../model/types";

type Props = {
  metadata: Draft["metadata"];
  onChange: (metadata: Draft["metadata"]) => void;
};

export default function MetadataFields({ metadata, onChange }: Props) {
  return (
    <>
      <div className="two">
        <label>
          Source
          <select
            value={metadata.source}
            onChange={(event) =>
              onChange({ ...metadata, source: event.target.value })
            }
          >
            {["web_form", "email", "api", "chat", "phone"].map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </label>
        <label>
          Device
          <select
            value={metadata.device_type}
            onChange={(event) =>
              onChange({ ...metadata, device_type: event.target.value })
            }
          >
            <option value="">No device</option>
            {["desktop", "mobile", "tablet"].map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </label>
      </div>
      <label>
        Browser
        <input
          value={metadata.browser}
          onChange={(event) =>
            onChange({ ...metadata, browser: event.target.value })
          }
        />
      </label>
    </>
  );
}
