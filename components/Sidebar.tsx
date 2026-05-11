"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const nav = [
  { href: "/", label: "Dashboard", icon: "⬡" },
  { href: "/upload", label: "Submit Video", icon: "↑" },
  { href: "/videos", label: "All Submissions", icon: "▤" },
  { href: "/review", label: "Review Queue", icon: "◈" },
  { href: "/campaigns", label: "Campaigns", icon: "◻" },
  { href: "/reports", label: "Reports & Cost", icon: "◇" },
  { href: "/architecture", label: "System Design", icon: "⬡" },
];

export default function Sidebar() {
  const path = usePathname();
  return (
    <aside style={{
      width: 220,
      minHeight: "100vh",
      background: "var(--bg2)",
      borderRight: "1px solid var(--border)",
      display: "flex",
      flexDirection: "column",
      padding: "0",
      position: "fixed",
      top: 0,
      left: 0,
      zIndex: 50,
    }}>
      {/* Logo */}
      <div style={{ padding: "20px 20px 16px", borderBottom: "1px solid var(--border)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{
            width: 32, height: 32, borderRadius: 8,
            background: "linear-gradient(135deg, #6366f1, #818cf8)",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 14, color: "white", fontWeight: 700,
          }}>P</div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 600, color: "var(--text)" }}>Parivestra</div>
            <div style={{ fontSize: 10, color: "var(--text3)", letterSpacing: "0.06em", textTransform: "uppercase" }}>QC Platform</div>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav style={{ padding: "12px 10px", flex: 1 }}>
        {nav.map((item) => {
          const active = path === item.href || (item.href !== "/" && path.startsWith(item.href));
          return (
            <Link key={item.href} href={item.href} style={{
              display: "flex", alignItems: "center", gap: 10,
              padding: "9px 12px", borderRadius: 8,
              marginBottom: 2,
              background: active ? "rgba(99,102,241,0.12)" : "transparent",
              color: active ? "var(--accent2)" : "var(--text2)",
              textDecoration: "none",
              fontSize: 13,
              fontWeight: active ? 500 : 400,
              transition: "all 0.12s",
              border: active ? "1px solid rgba(99,102,241,0.2)" : "1px solid transparent",
            }}>
              <span style={{ fontSize: 12, opacity: active ? 1 : 0.6 }}>{item.icon}</span>
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div style={{ padding: "16px 20px", borderTop: "1px solid var(--border)" }}>
        <div style={{ fontSize: 11, color: "var(--text3)", lineHeight: 1.6 }}>
          <div style={{ color: "var(--text2)", fontWeight: 500, marginBottom: 2 }}>Free tier APIs</div>
          <div>Groq Whisper · Gemini Flash</div>
          <div>~$0.008/video</div>
        </div>
      </div>
    </aside>
  );
}
