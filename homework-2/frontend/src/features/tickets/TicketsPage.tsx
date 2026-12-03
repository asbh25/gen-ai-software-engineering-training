import { useTicketWorkspace } from "./hooks/useTicketWorkspace";
import TicketInbox from "./components/inbox/TicketInbox";
import TicketEditor from "./components/editor/TicketEditor";
import TicketImport from "./components/import/TicketImport";
import TicketStats from "./components/workspace/TicketStats";
import WorkspaceHeader from "./components/workspace/WorkspaceHeader";
import "./styles.css";

export default function TicketsPage() {
  const workspace = useTicketWorkspace();

  return (
    <>
      <WorkspaceHeader busy={workspace.busy} onCreate={workspace.create} />
      <TicketStats tickets={workspace.tickets} />
      {workspace.error && (
        <div className="notice error" role="alert">
          {workspace.error}
        </div>
      )}
      {workspace.message && (
        <div className="notice" role="status">
          {workspace.message}
        </div>
      )}
      <div className="workspace">
        <TicketInbox
          tickets={workspace.tickets}
          selectedId={workspace.selected?.id}
          filters={workspace.filters}
          busy={workspace.busy}
          loading={workspace.loading}
          onFiltersChange={workspace.setFilters}
          onApplyFilters={workspace.applyFilters}
          onSelect={workspace.view}
        />
        <TicketEditor
          key={workspace.editorSession}
          ticket={workspace.selected}
          editing={workspace.editing}
          busy={workspace.busy}
          onSave={workspace.save}
          onEdit={workspace.edit}
          onCancel={workspace.cancelEdit}
          onClassify={workspace.classify}
          onDelete={workspace.remove}
        />
      </div>
      <TicketImport
        busy={workspace.busy}
        summary={workspace.summary}
        onImport={workspace.importTickets}
        onFileChange={workspace.clearImportSummary}
      />
    </>
  );
}
