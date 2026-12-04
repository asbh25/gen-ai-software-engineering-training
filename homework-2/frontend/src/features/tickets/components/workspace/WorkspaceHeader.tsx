type Props = { busy: boolean; onCreate: () => void };

export default function WorkspaceHeader({ busy, onCreate }: Props) {
  return (
    <header>
      <div>
        <p className="eyebrow">CUSTOMER OPERATIONS / WORKSPACE</p>
        <h1>
          A little clarity.
          <br />A better response.
        </h1>
        <p className="intro">
          Bring every conversation into focus. Triage, classify, and keep things
          moving.
        </p>
      </div>
      <button className="primary" onClick={onCreate} disabled={busy}>
        ＋ New ticket
      </button>
    </header>
  );
}
