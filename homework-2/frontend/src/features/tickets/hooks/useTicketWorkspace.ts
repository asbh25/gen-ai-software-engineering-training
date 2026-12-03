import { useEffect, useState } from "react";
import { ticketApi } from "../api/ticketApi";
import { emptyFilters } from "../model/constants";
import type { Draft, ImportFormat, Summary, Ticket } from "../model/types";

const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : "Operation failed";

export function useTicketWorkspace() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [selected, setSelected] = useState<Ticket | null>(null);
  const [editing, setEditing] = useState(false);
  const [editorSession, setEditorSession] = useState(0);
  const [busy, setBusy] = useState(true);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [filters, setFilters] = useState(emptyFilters);
  const [summary, setSummary] = useState<Summary | null>(null);

  useEffect(() => {
    let active = true;
    ticketApi
      .list(emptyFilters)
      .then((data) => {
        if (active) setTickets(data);
      })
      .catch((error) => {
        if (active) setError(errorMessage(error));
      })
      .finally(() => {
        if (active) {
          setLoading(false);
          setBusy(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  async function load() {
    setLoading(true);
    try {
      setTickets(await ticketApi.list(filters));
    } finally {
      setLoading(false);
    }
  }

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await action();
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  function create() {
    setSelected(null);
    setEditorSession((session) => session + 1);
    setEditing(true);
    setError("");
    setMessage("");
  }

  async function view(ticket: Ticket) {
    await run(async () => {
      setSelected(await ticketApi.get(ticket.id));
      setEditing(false);
    });
  }

  async function save(draft: Draft) {
    await run(async () => {
      const ticket = selected
        ? await ticketApi.update(selected.id, draft)
        : await ticketApi.create(draft);
      setSelected(ticket);
      setEditing(false);
      await load();
      setMessage("Ticket saved.");
    });
  }

  async function classify(ticket: Ticket) {
    await run(async () => {
      await ticketApi.classify(ticket.id);
      setSelected(await ticketApi.get(ticket.id));
      await load();
      setMessage("Classification complete.");
    });
  }

  async function remove(ticket: Ticket) {
    await run(async () => {
      await ticketApi.remove(ticket.id);
      setSelected(null);
      setEditing(false);
      await load();
      setMessage("Ticket deleted.");
    });
  }

  async function importTickets(
    file: File | undefined,
    format: ImportFormat,
    autoClassify: boolean,
  ) {
    if (!file) {
      setError("Choose a file to import.");
      return;
    }
    await run(async () => {
      setSummary(await ticketApi.import(file, format, autoClassify));
      await load();
      setMessage("Import complete.");
    });
  }

  return {
    tickets,
    selected,
    editing,
    editorSession,
    busy,
    loading,
    message,
    error,
    filters,
    summary,
    setFilters,
    create,
    view,
    save,
    classify,
    remove,
    importTickets,
    applyFilters: () => run(load),
    edit: () => setEditing(true),
    cancelEdit: () => setEditing(false),
    clearImportSummary: () => setSummary(null),
  };
}
