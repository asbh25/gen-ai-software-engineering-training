import type { ReactNode } from "react";
import "./layout.css";

export default function SupportLayout({ children }: { children: ReactNode }) {
  return (
    <div className="shell">
      <aside className="rail">
        <a className="brand" href="/">
          s<span>↗</span>
        </a>
        <span className="rail-title">SUPPORT DESK</span>
        <span className="rail-bottom">HW / 02</span>
      </aside>
      <main>
        {children}
        <footer>
          <span>SUPPORT DESK / INTELLIGENT CUSTOMER SUPPORT</span>
          <span>Built for a thoughtful response.</span>
        </footer>
      </main>
    </div>
  );
}
