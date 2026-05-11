"use client";
import { useEffect, useState } from "react";
import Sidebar from "@/components/Sidebar";
import Link from "next/link";

export default function ReviewPage() {
  const [videos, setVideos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () => fetch("/api/videos?status=review").then(r => r.json()).then(d => { setVideos(d); setLoading(false); });

  useEffect(() => { load(); const i = setInterval(load, 6000); return () => clearInterval(i); }, []);

  const decide = async (id: string, status: "approved" | "rejected") => {
    await fetch(`/api/videos/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
    load();
  };

  return (
    <div style={{ display: "flex", minHeight: "100vh" }}>
      <Sidebar />
      <main style={{ marginLeft: 220, flex: 1, padding: "28px 32px" }}>
        <div style={{ marginBottom: 24 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 600 }}>Review Queue</h1>
            {videos.length > 0 && (
              <span style={{ padding: "3px 10px", background: "rgba(245,158,11,0.15)", color: "var(--amber)", borderRadius: 100, fontSize: 12, fontWeight: 600, border: "1px solid rgba(245,158,11,0.25)" }}>
                {videos.length} pending
              </span>
            )}
          </div>
          <p style={{ margin: 0, color: "var(--text3)", fontSize: 13 }}>
            Videos that scored {">"}35 but {"<"}78 — AI is uncertain, human judgment needed
          </p>
        </div>

        {loading ? (
          <div style={{ textAlign: "center", color: "var(--text3)", padding: 60 }}>Loading...</div>
        ) : videos.length === 0 ? (
          <div className="card" style={{ textAlign: "center", padding: "60px 32px" }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>✅</div>
            <div style={{ fontSize: 18, fontWeight: 500, marginBottom: 8 }}>Review queue is empty!</div>
            <div style={{ color: "var(--text3)", fontSize: 14, marginBottom: 24 }}>
              All videos have been auto-decided. The AI is handling things well.
            </div>
            <Link href="/upload"><button className="btn-primary">Submit a video to test</button></Link>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {videos.map(v => (
              <div key={v.id} className="card fade-up" style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 20, alignItems: "start" }}>
                <div>
                  {/* Header */}
                  <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 14 }}>
                    <div style={{ width: 40, height: 40, borderRadius: 8, background: "var(--bg3)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>🎬</div>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 15 }}>{v.creatorName}</div>
                      <div style={{ fontSize: 12, color: "var(--text3)" }}>{v.campaignName} · {v.deliverableType} · {new Date(v.submittedAt).toLocaleString()}</div>
                    </div>
                    <div style={{ marginLeft: "auto", display: "flex", gap: 16, textAlign: "center" }}>
                      <div>
                        <div style={{ fontSize: 22, fontWeight: 700, fontFamily: "Space Mono, monospace", color: v.qcScore >= 65 ? "var(--amber)" : "var(--red)" }}>{v.qcScore ?? "—"}</div>
                        <div style={{ fontSize: 10, color: "var(--text3)", textTransform: "uppercase" }}>QC Score</div>
                      </div>
                      <div>
                        <div style={{ fontSize: 22, fontWeight: 700, fontFamily: "Space Mono, monospace", color: "var(--cyan)" }}>{v.goodnessScore ?? "—"}</div>
                        <div style={{ fontSize: 10, color: "var(--text3)", textTransform: "uppercase" }}>Goodness</div>
                      </div>
                    </div>
                  </div>

                  {/* Decision reason */}
                  {v.qcResult?.decisionReason && (
                    <div style={{ padding: "8px 12px", background: "rgba(245,158,11,0.08)", borderRadius: 8, borderLeft: "3px solid var(--amber)", fontSize: 12, color: "var(--text2)", marginBottom: 12 }}>
                      <strong style={{ color: "var(--amber)" }}>Why in review: </strong>{v.qcResult.decisionReason}
                    </div>
                  )}

                  {/* Checks summary */}
                  {v.qcResult?.checks?.length > 0 && (
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
                      {v.qcResult.checks.slice(0, 5).map((c: any, i: number) => (
                        <div key={i} style={{
                          padding: "4px 10px", borderRadius: 6, fontSize: 11,
                          background: c.passed ? "rgba(34,197,94,0.08)" : "rgba(239,68,68,0.08)",
                          color: c.passed ? "var(--green)" : "var(--red)",
                          border: `1px solid ${c.passed ? "rgba(34,197,94,0.2)" : "rgba(239,68,68,0.2)"}`,
                        }}>
                          {c.passed ? "✓" : "✗"} {c.checkName}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Flags */}
                  {v.qcResult?.flags?.length > 0 && (
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      {v.qcResult.flags.map((f: any, i: number) => (
                        <span key={i} style={{
                          padding: "3px 8px", borderRadius: 4, fontSize: 11,
                          background: f.severity === "high" ? "rgba(239,68,68,0.1)" : "rgba(245,158,11,0.1)",
                          color: f.severity === "high" ? "var(--red)" : "var(--amber)",
                          border: `1px solid ${f.severity === "high" ? "rgba(239,68,68,0.25)" : "rgba(245,158,11,0.25)"}`,
                        }}>
                          ⚑ {f.type.replace(/_/g, " ")}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Transcript snippet */}
                  {v.qcResult?.transcript && (
                    <div style={{ marginTop: 10, padding: "8px 10px", background: "var(--bg3)", borderRadius: 6, fontSize: 11, color: "var(--text3)", lineHeight: 1.6 }}>
                      <span style={{ color: "var(--text2)", fontWeight: 500 }}>Transcript: </span>
                      {v.qcResult.transcript.slice(0, 180)}...
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div style={{ display: "flex", flexDirection: "column", gap: 8, minWidth: 130 }}>
                  <button onClick={() => decide(v.id, "approved")}
                    style={{ padding: "12px 20px", borderRadius: 8, border: "1px solid rgba(34,197,94,0.35)", background: "rgba(34,197,94,0.1)", color: "var(--green)", cursor: "pointer", fontWeight: 600, fontSize: 14 }}>
                    ✓ Approve
                  </button>
                  <button onClick={() => decide(v.id, "rejected")}
                    style={{ padding: "12px 20px", borderRadius: 8, border: "1px solid rgba(239,68,68,0.35)", background: "rgba(239,68,68,0.1)", color: "var(--red)", cursor: "pointer", fontWeight: 600, fontSize: 14 }}>
                    ✗ Reject
                  </button>
                  <div style={{ fontSize: 11, color: "var(--text3)", textAlign: "center", lineHeight: 1.5 }}>
                    {v.processingTimeMs ? `${(v.processingTimeMs / 1000).toFixed(1)}s` : ""}<br/>AI processing
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
