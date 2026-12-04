import { expect, it } from "vitest";
import { blank, toDraft } from "./draft";
import { label } from "../../../shared/lib/format";
it("builds independent drafts and strips server fields for PUT", () => {
  const a = blank(),
    b = blank();
  a.tags.push("vip");
  expect(b.tags).toEqual([]);
  const t = {
    ...a,
    id: "x",
    classification: null,
    decisions: [],
    manual_override: false,
    created_at: "now",
    updated_at: "now",
    resolved_at: null,
  };
  const draft = toDraft(t);
  draft.tags.push("new");
  draft.metadata.source = "email";
  expect(t.tags).toEqual(["vip"]);
  expect(t.metadata.source).toBe("web_form");
  expect(draft).not.toHaveProperty("id");
  expect(draft.auto_classify).toBe(false);
  expect(label("waiting_customer")).toBe("waiting customer");
});
