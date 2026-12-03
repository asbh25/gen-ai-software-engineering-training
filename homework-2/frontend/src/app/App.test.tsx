import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import App from "./App";
import { blank } from "../features/tickets/model/draft";
import type { Ticket, Classification } from "../features/tickets/model/types";
let rows: Ticket[], fail: unknown;
const classification: Classification = {
  category: "account_access",
  priority: "urgent",
  confidence: 0.8,
  reasoning: "Matched login",
  keywords: ["login"],
  rule_version: "rules-v1",
};
function ticket(): Ticket {
  return {
    ...blank(),
    id: "a",
    subject: "Login blocked",
    description: "Cannot login today.",
    customer_name: "Ada",
    customer_email: "ada@example.com",
    customer_id: "c1",
    created_at: "2026-11-25T10:00:00Z",
    updated_at: "2026-11-25T10:00:00Z",
    resolved_at: null,
    classification: null,
    manual_override: false,
    decisions: [],
  };
}
beforeEach(() => {
  rows = [ticket()];
  fail = undefined;
  vi.stubGlobal(
    "fetch",
    vi.fn(async (path: string, options: RequestInit) => {
      if (fail !== undefined) throw fail;
      let data: unknown;
      if (path.startsWith("/tickets/import"))
        data = {
          total: 3,
          successful: 1,
          failed: 2,
          ids: ["a"],
          errors: [
            { record: 2, error: "Invalid", fields: { email: "bad" } },
            { record: 3, error: "Missing" },
          ],
        };
      else if (path.endsWith("/auto-classify")) {
        rows[0] = {
          ...rows[0],
          classification,
          category: "account_access",
          priority: "urgent",
          decisions: [{}],
        };
        data = classification;
      } else if (options.method === "DELETE") {
        rows = [];
        return { status: 204, ok: true };
      } else if (options.method === "POST" || options.method === "PUT") {
        const draft = JSON.parse(options.body as string);
        rows = [{ ...ticket(), ...draft }];
        data = rows[0];
      } else data = path.includes("?") ? rows : rows[0];
      return { status: 200, ok: true, json: async () => structuredClone(data) };
    }),
  );
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("starts a fresh draft for each new ticket and discards cancelled edits", async () => {
  await ready();
  await fireEvent.click(screen.getByText("＋ New ticket"));
  await fireEvent.change(screen.getByLabelText("Subject"), {
    target: { value: "Unsaved draft" },
  });
  await fireEvent.click(screen.getByText("＋ New ticket"));
  expect(screen.getByLabelText("Subject")).toHaveValue("");
  await fireEvent.click(screen.getByText("Cancel"));
  await fireEvent.click(screen.getByRole("button", { name: /Login blocked/ }));
  await screen.findByText("Conversation details");
  await fireEvent.click(screen.getByText("Edit ticket"));
  await fireEvent.change(screen.getByLabelText("Subject"), {
    target: { value: "Unsaved edit" },
  });
  await fireEvent.click(screen.getByText("Cancel"));
  await fireEvent.click(screen.getByText("Edit ticket"));
  expect(screen.getByLabelText("Subject")).toHaveValue("Login blocked");
  expect(fetch).not.toHaveBeenCalledWith(
    expect.anything(),
    expect.objectContaining({ method: "PUT" }),
  );
});
async function ready() {
  render(<App />);
  await screen.findByRole("button", { name: /Login blocked/ });
  await waitFor(() =>
    expect(screen.getByRole("button", { name: "＋ New ticket" })).toBeEnabled(),
  );
}
it("filters real list requests and shows empty state", async () => {
  await ready();
  await fireEvent.change(screen.getByLabelText("Category"), {
    target: { value: "billing_question" },
  });
  await fireEvent.change(screen.getByLabelText("Priority"), {
    target: { value: "low" },
  });
  await fireEvent.change(screen.getByLabelText("Status"), {
    target: { value: "closed" },
  });
  rows = [];
  await fireEvent.click(screen.getByText("Apply filters"));
  await screen.findByText("A clear inbox.");
  expect(fetch).toHaveBeenLastCalledWith(
    "/tickets?category=billing_question&priority=low&status=closed",
    { method: "GET" },
  );
});
it("creates a fully populated ticket and displays details", async () => {
  await ready();
  await fireEvent.click(screen.getByText("＋ New ticket"));
  for (const [name, value] of Object.entries({
    "Customer ID": "c9",
    "Customer name": "Grace",
    Email: "grace@example.com",
    Subject: "An invoice question",
    Description: "Please review my invoice.",
    "Assigned to": "agent-a",
    "Tags (comma separated)": "billing, vip",
    Browser: "Firefox",
  })) {
    await fireEvent.change(screen.getByLabelText(name), { target: { value } });
  }
  for (const [name, value] of Object.entries({
    "Ticket category": "billing_question",
    "Ticket priority": "high",
    "Ticket status": "resolved",
    Source: "email",
    Device: "mobile",
  })) {
    await fireEvent.change(screen.getByLabelText(name), { target: { value } });
  }
  await fireEvent.click(screen.getByLabelText("Classify automatically"));
  await fireEvent.submit(screen.getByText("Save ticket").closest("form")!);
  await screen.findByText("Ticket saved.");
  expect(screen.getByText(/agent-a \/ billing, vip/)).toBeInTheDocument();
  expect(screen.getByText(/email · mobile · Firefox/)).toBeInTheDocument();
  expect(screen.getByText("Not resolved")).toBeInTheDocument();
});
it("views, edits, classifies, and deletes a ticket", async () => {
  await ready();
  await fireEvent.click(screen.getByRole("button", { name: /Login blocked/ }));
  await screen.findByText("Conversation details");
  await fireEvent.click(screen.getByText("Edit ticket"));
  await fireEvent.change(screen.getByLabelText("Subject"), {
    target: { value: "Edited login" },
  });
  await fireEvent.change(screen.getByLabelText("Assigned to"), {
    target: { value: "" },
  });
  await fireEvent.change(screen.getByLabelText("Tags (comma separated)"), {
    target: { value: "" },
  });
  await fireEvent.submit(screen.getByText("Save ticket").closest("form")!);
  await screen.findByText("Ticket saved.");
  await fireEvent.click(screen.getByText("Auto-classify"));
  await screen.findByText("Classification complete.");
  expect(screen.getByText("80% rule confidence")).toBeInTheDocument();
  await fireEvent.click(screen.getByText("Delete ticket"));
  await screen.findByText("Ticket deleted.");
  await screen.findByText("A clear inbox.");
});
it("shows stored classification and manual overrides with empty optional metadata", async () => {
  rows = [
    {
      ...ticket(),
      classification: { ...classification, keywords: [] },
      manual_override: true,
      resolved_at: "2026-11-25T11:00:00Z",
      metadata: { source: "api", device_type: "", browser: "" },
    },
  ];
  await ready();
  await fireEvent.click(screen.getByRole("button", { name: /Login blocked/ }));
  await screen.findByText("Manual override active.");
  expect(screen.getByText("Keywords: None")).toBeInTheDocument();
  expect(screen.getByText("api · No device · No browser")).toBeInTheDocument();
});
it("cancels creation and rejects missing import file", async () => {
  await ready();
  await fireEvent.click(screen.getByText("＋ New ticket"));
  await fireEvent.click(screen.getByText("Cancel"));
  await fireEvent.submit(screen.getByText("Import tickets ↗").closest("form")!);
  await screen.findByRole("alert");
  expect(screen.getByText("Choose a file to import.")).toBeInTheDocument();
});
it("imports and displays each row error, including optional fields", async () => {
  await ready();
  await fireEvent.change(screen.getByLabelText("File format"), {
    target: { value: "json" },
  });
  await fireEvent.change(screen.getByLabelText("Ticket file"), {
    target: { files: [new File(["[]"], "sample.json")] },
  });
  await fireEvent.click(screen.getByLabelText("Auto-classify import"));
  await fireEvent.submit(screen.getByText("Import tickets ↗").closest("form")!);
  await screen.findByText("Import complete.");
  expect(
    screen.getByText("3 total · 1 imported · 2 failed"),
  ).toBeInTheDocument();
  expect(screen.getByText(/Record 2: Invalid/)).toBeInTheDocument();
  await fireEvent.change(screen.getByLabelText("Ticket file"), {
    target: { files: [] },
  });
  expect(
    screen.queryByText("3 total · 1 imported · 2 failed"),
  ).not.toBeInTheDocument();
});
it("shows errors for failed loading, detail, and save operations", async () => {
  await ready();
  fail = new Error("Offline");
  await fireEvent.click(screen.getByRole("button", { name: /Login blocked/ }));
  await screen.findByText("Offline");
  fail = "non-error failure";
  await fireEvent.click(screen.getByText("Apply filters"));
  await screen.findByText("Operation failed");
  fail = undefined;
  await fireEvent.click(screen.getByText("＋ New ticket"));
  fail = new Error("Save failed");
  await fireEvent.submit(screen.getByText("Save ticket").closest("form")!);
  await screen.findByText("Save failed");
});
it("reports initial API failure and clears the loading state", async () => {
  fail = new Error("Server unavailable");
  render(<App />);
  await screen.findByRole("alert");
  expect(screen.getByText("Server unavailable")).toBeInTheDocument();
  expect(screen.queryByText("Loading conversations…")).not.toBeInTheDocument();
});
it("shows assigned and tagged classified tickets and imports with default classification", async () => {
  rows = [
    {
      ...ticket(),
      priority: "high",
      assigned_to: "Alex",
      tags: ["vip"],
      classification,
      metadata: { source: "phone", browser: "Safari", device_type: "tablet" },
    },
  ];
  await ready();
  await fireEvent.click(screen.getByRole("button", { name: /Login blocked/ }));
  await screen.findByText("Alex / vip");
  await fireEvent.click(screen.getByText("Edit ticket"));
  expect(screen.getByLabelText("Assigned to")).toHaveValue("Alex");
  await fireEvent.click(screen.getByText("Cancel"));
  await fireEvent.change(screen.getByLabelText("Ticket file"), {
    target: { files: null },
  });
  await fireEvent.change(screen.getByLabelText("Ticket file"), {
    target: { files: [new File(["<tickets/>"], "tickets.xml")] },
  });
  await fireEvent.change(screen.getByLabelText("File format"), {
    target: { value: "xml" },
  });
  await fireEvent.submit(screen.getByText("Import tickets ↗").closest("form")!);
  await screen.findByText("Import complete.");
  expect(fetch).toHaveBeenCalledWith(
    "/tickets/import?format=xml&auto_classify=true",
    expect.anything(),
  );
});
