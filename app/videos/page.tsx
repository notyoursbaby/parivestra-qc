"use client";
import { useEffect, useState } from "react";
import Sidebar from "@/components/Sidebar";
import Link from "next/link";

const STATUS_COLORS: Record<string, string> = {
  approved: "var(--green)", rejected: "var(--red)", review: "var(--amber)",
  processing: "var(--accent2)", pending: "var(--text3)",
};

export default function VideosPage() {
  const [videos, setVideos] = useState<any[]>([]);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const res = await fetch("/api/videos");
    const data = await res.json();
    setVideos(data);
    setLoading(false);
  };

  useEffect(() => {
    load();
    const i = setInterval(load, 5000);
    return () => clearInterval(i);
  }, []);

  const filtered = videos.filter(v => {
    const matchStatus = filter === "all" || v.status === filter;
    const matchSearch = !search || v.creatorName.toLowerCase().includes(search.toLowerCase()) || v.campaignName.toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchSearch;
  });

  const handleStatusUpdate = async (id: string, status: string) => {
    await fetch(`/api/videos/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
    load();
    if (selected?.id === id) setSelected({ ...selected, status });
  };

  return (
    <div style={{ display: "flex", minHeight: "100vh" }}>
      <Sidebar />
      <main style={{ marginLeft: 220, flex: 1, padding: "28px 32px", maxWidth: "calc(100vw - 220px)" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 600 }}>All Submissions</h1>
            <p style={{ margin: "4px 0 0", color: "var(--text3)", fontSize: 13 }}>{videos.length} total videos</p>
          </div>
          <Link href="/upload"><button className="btn-primary">+ Submit New</button></Link>
        </div>

        {/* Filters */}
        <div style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap", alignItems: "center" }}>
          {["all", "approved", "review", "rejected", "processing", "pending"].map(s => (
            <button key={s} onClick={() => setFilter(s)} style={{
              padding: "6px 14px", borderRadius: 100, fontSize: 12, cursor: "pointer", border: "1px solid",
              background: filter === s ? "rgba(99,102,241,0.15)" : "transparent",
              borderColor: filter === s ? "rgba(99,102,241,0.4)" : "var(--border2)",
              color: filter === s ? "var(--accent2)" : "var(--text2)",
              fontWeight: filter === s ? 600 : 400,
            }}>
              {s.charAt(0).toUpperCase() + s.slice(1)}
              <span style={{ marginLeft: 6, opacity: 0.6 }}>{s === "all" ? videos.length : videos.filter(v => v.status === s).length}</span>
            </button>
          ))}
          <input placeholder="Search creator / campaign..." value={search} onChange={e => setSearch(e.target.value)}
            style={{ marginLeft: "auto", width: 220, padding: "7px 12px", fontSize: 12 }} />
        </div>

        <div style={{ display: "grid", gridTemplateColumns: selected ? "1fr 380px" : "1fr", gap: 20 }}>
          {/* Table */}
          <div className="card" style={{ padding: 0, overflow: "hidden" }}>
            {loading ? (
              <div style={{ padding: 40, textAlign: "center", color: "var(--text3)" }}>Loading...</div>
            ) : filtered.length === 0 ? (
              <div style={{ padding: 40, textAlign: "center", color: "var(--text3)" }}>
                No videos found. <Link href="/upload" style={{ color: "var(--accent2)" }}>Submit one →</Link>
              </div>
            ) : (
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ borderBottom: "1px solid var(--border)", background: "var(--bg3)" }}>
                    {["Creator", "Campaign", "Type", "QC Score", "Goodness", "Flags", "Status", "Actions"].map(h => (
                      <th key={h} style={{ textAlign: "left", padding: "10px 14px", fontSize: 11, color: "var(--text3)", fontWeight: 500, textTransform: "uppercase", letterSpacing: "0.05em" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(v => (
                    <tr key={v.id}
                      onClick={() => setSelected(selected?.id === v.id ? null : v)}
                      style={{ borderBottom: "1px solid var(--border)", cursor: "pointer", background: selected?.id === v.id ? "rgba(99,102,241,0.06)" : "transparent", transition: "background 0.1s" }}>
                      <td style={{ padding: "10px 14px", fontSize: 13, fontWeight: 500 }}>{v.creatorName}</td>
                      <td style={{ padding: "10px 14px", fontSize: 12, color: "var(--text2)" }}>{v.campaignName}</td>
                      <td style={{ padding: "10px 14px", fontSize: 11, color: "var(--text3)", textTransform: "uppercase", letterSpacing: "0.04em" }}>{v.deliverableType}</td>
                      <td style={{ padding: "10px 14px", fontFamily: "Space Mono, monospace", fontSize: 14, color: v.qcScore !== null ? (v.qcScore >= 75 ? "var(--green)" : v.qcScore >= 40 ? "var(--amber)" : "var(--red)") : "var(--text3)" }}>
                        {v.qcScore !== null ? v.qcScore : "—"}
                      </td>
                      <td style={{ padding: "10px 14px", fontFamily: "Space Mono, monospace", fontSize: 14, color: "var(--cyan)" }}>
                        {v.goodnessScore !== null ? v.goodnessScore : "—"}
                      </td>
                      <td style={{ padding: "10px 14px", fontSize: 12, color: "var(--amber)" }}>
                        {v.qcResult?.flags?.length ?? "—"}
                      </td>
                      <td style={{ padding: "10px 14px" }}>
                        <span className={`badge badge-${v.status}`}>{v.status}</span>
                      </td>
                      <td style={{ padding: "10px 14px" }}>
                        {v.status === "review" && (
                          <div style={{ display: "flex", gap: 4 }}>
                            <button onClick={e => { e.stopPropagation(); handleStatusUpdate(v.id, "approved"); }}
                              style={{ padding: "3px 8px", fontSize: 11, border: "1px solid rgba(34,197,94,0.3)", background: "rgba(34,197,94,0.1)", color: "var(--green)", borderRadius: 5, cursor: "pointer" }}>✓</button>
                            <button onClick={e => { e.stopPropagation(); handleStatusUpdate(v.id, "rejected"); }}
                              style={{ padding: "3px 8px", fontSize: 11, border: "1px solid rgba(239,68,68,0.3)", background: "rgba(239,68,68,0.1)", color: "var(--red)", borderRadius: 5, cursor: "pointer" }}>✗</button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Detail panel */}
          {selected && (
            <div className="card fade-up" style={{ alignSelf: "start", position: "sticky", top: 20 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 15 }}>{selected.creatorName}</div>
                  <div style={{ fontSize: 12, color: "var(--text3)", marginTop: 2 }}>{selected.campaignName}</div>
                </div>
                <button onClick={() => setSelected(null)} style={{ background: "none", border: "none", color: "var(--text3)", cursor: "pointer", fontSize: 18 }}>×</button>
              </div>

              {/* Scores */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 16 }}>
                <div style={{ padding: "12px", background: "var(--bg3)", borderRadius: 8, textAlign: "center" }}>
                  <div style={{ fontSize: 11, color: "var(--text3)", marginBottom: 4 }}>QC Score</div>
                  <div style={{ fontSize: 28, fontWeight: 700, fontFamily: "Space Mono, monospace", color: selected.qcScore >= 75 ? "var(--green)" : selected.qcScore >= 40 ? "var(--amber)" : "var(--red)" }}>
                    {selected.qcScore ?? "—"}
                  </div>
                </div>
                <div style={{ padding: "12px", background: "var(--bg3)", borderRadius: 8, textAlign: "center" }}>
                  <div style={{ fontSize: 11, color: "var(--text3)", marginBottom: 4 }}>Goodness</div>
                  <div style={{ fontSize: 28, fontWeight: 700, fontFamily: "Space Mono, monospace", color: "var(--cyan)" }}>
                    {selected.goodnessScore ?? "—"}
                  </div>
                </div>
              </div>

              <span className={`badge badge-${selected.status}`} style={{ marginBottom: 16, display: "inline-flex" }}>{selected.status}</span>

              {selected.qcResult && (
                <>
                  {/* Decision reason */}
                  <div style={{ padding: "10px 12px", background: "var(--bg3)", borderRadius: 8, fontSize: 12, color: "var(--text2)", marginBottom: 12, lineHeight: 1.6 }}>
                    {selected.qcResult.decisionReason}
                  </div>

                  {/* Flags */}
                  {selected.qcResult.flags?.length > 0 && (
                    <div style={{ marginBottom: 14 }}>
                      <div style={{ fontSize: 11, color: "var(--text3)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 8 }}>Flags ({selected.qcResult.flags.length})</div>
                      {selected.qcResult.flags.map((f: any, i: number) => (
                        <div key={i} style={{
                          padding: "8px 10px", borderRadius: 6, marginBottom: 6, fontSize: 12,
                          background: f.severity === "high" ? "rgba(239,68,68,0.08)" : f.severity === "medium" ? "rgba(245,158,11,0.08)" : "rgba(139,144,160,0.08)",
                          borderLeft: `3px solid ${f.severity === "high" ? "var(--red)" : f.severity === "medium" ? "var(--amber)" : "var(--text3)"}`,
                        }}>
                          <div style={{ fontWeight: 500, color: f.severity === "high" ? "var(--red)" : f.severity === "medium" ? "var(--amber)" : "var(--text2)", textTransform: "uppercase", fontSize: 10, letterSpacing: "0.05em", marginBottom: 2 }}>
                            {f.type.replace(/_/g, " ")} · {f.severity}
                          </div>
                          <div style={{ color: "var(--text2)" }}>{f.description}</div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Checks */}
                  {selected.qcResult.checks?.length > 0 && (
                    <div style={{ marginBottom: 14 }}>
                      <div style={{ fontSize: 11, color: "var(--text3)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 8 }}>QC Checks</div>
                      {selected.qcResult.checks.map((c: any, i: number) => (
                        <div key={i} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "5px 0", borderBottom: "1px solid var(--border)", fontSize: 12 }}>
                          <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
                            <span>{c.passed ? "✓" : "✗"}</span>
                            <span style={{ color: "var(--text2)" }}>{c.checkName}</span>
                          </span>
                          <span style={{ fontFamily: "Space Mono, monospace", color: c.passed ? "var(--green)" : "var(--red)" }}>{c.score}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Transcript */}
                  {selected.qcResult.transcript && (
                    <div>
                      <div style={{ fontSize: 11, color: "var(--text3)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 6 }}>Transcript</div>
                      <div style={{ fontSize: 12, color: "var(--text2)", background: "var(--bg3)", padding: "10px", borderRadius: 8, lineHeight: 1.7, maxHeight: 120, overflowY: "auto" }}>
                        {selected.qcResult.transcript}
                      </div>
                    </div>
                  )}

                  {/* AI Summary */}
                  {selected.qcResult.aiSummary && (
                    <div style={{ marginTop: 12, padding: "10px 12px", background: "rgba(99,102,241,0.08)", borderRadius: 8, fontSize: 12, color: "var(--text2)", borderLeft: "3px solid var(--accent)" }}>
                      <div style={{ fontSize: 10, color: "var(--accent2)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 4 }}>AI Summary</div>
                      {selected.qcResult.aiSummary}
                    </div>
                  )}
                </>
              )}

              {selected.status === "review" && (
                <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
                  <button className="btn-primary" style={{ flex: 1, background: "rgba(34,197,94,0.15)", color: "var(--green)", border: "1px solid rgba(34,197,94,0.3)" }}
                    onClick={() => handleStatusUpdate(selected.id, "approved")}>
                    ✓ Approve
                  </button>
                  <button className="btn-primary" style={{ flex: 1, background: "rgba(239,68,68,0.15)", color: "var(--red)", border: "1px solid rgba(239,68,68,0.3)" }}
                    onClick={() => handleStatusUpdate(selected.id, "rejected")}>
                    ✗ Reject
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
