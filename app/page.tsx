"use client";
import { useEffect, useState } from "react";
import Sidebar from "@/components/Sidebar";
import Link from "next/link";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell
} from "recharts";

interface Stats {
  overall: {
    total: number; approved: number; rejected: number; review: number;
    pending: number; processing: number; avgQcScore: number; avgGoodnessScore: number;
    automationRate: number; estimatedCostUsd: number; costPerVideo: number;
  };
  byCampaign: { campaignId: string; campaignName: string; total: number; approved: number; rejected: number; review: number; avgScore: number }[];
}

function ScoreRing({ score, size = 80, color = "#6366f1" }: { score: number; size?: number; color?: string }) {
  const r = (size - 10) / 2;
  const circ = 2 * Math.PI * r;
  const dash = (score / 100) * circ;
  return (
    <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#1e2230" strokeWidth={6} />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={6}
        strokeDasharray={`${dash} ${circ}`} strokeLinecap="round"
        style={{ transition: "stroke-dasharray 0.8s ease" }} />
    </svg>
  );
}

function StatCard({ label, value, sub, color = "var(--text)", big = false }: any) {
  return (
    <div className="card" style={{ position: "relative", overflow: "hidden" }}>
      <div style={{ fontSize: 11, color: "var(--text3)", textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 8 }}>{label}</div>
      <div style={{ fontSize: big ? 36 : 28, fontWeight: 600, color, lineHeight: 1, marginBottom: 4 }}>{value}</div>
      {sub && <div style={{ fontSize: 12, color: "var(--text3)" }}>{sub}</div>}
    </div>
  );
}

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const [s, v] = await Promise.all([
        fetch("/api/stats").then((r) => r.json()),
        fetch("/api/videos?limit=5").then((r) => r.json()),
      ]);
      setStats(s);
      setSubmissions(v.slice(0, 8));
      setLoading(false);
    };
    load();
    const interval = setInterval(load, 4000);
    return () => clearInterval(interval);
  }, []);

  const pieData = stats ? [
    { name: "Approved", value: stats.overall.approved, color: "#22c55e" },
    { name: "Rejected", value: stats.overall.rejected, color: "#ef4444" },
    { name: "Review", value: stats.overall.review, color: "#f59e0b" },
    { name: "Processing", value: stats.overall.processing + stats.overall.pending, color: "#6366f1" },
  ].filter(d => d.value > 0) : [];

  const campaignData = stats?.byCampaign.map(c => ({
    name: c.campaignName.split(" ").slice(0, 2).join(" "),
    approved: c.approved, rejected: c.rejected, review: c.review,
  })) || [];

  return (
    <div style={{ display: "flex", minHeight: "100vh" }}>
      <Sidebar />
      <main style={{ marginLeft: 220, flex: 1, padding: "28px 32px", maxWidth: "calc(100vw - 220px)" }}>

        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 28 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 600, color: "var(--text)" }}>QC Dashboard</h1>
            <p style={{ margin: "4px 0 0", color: "var(--text3)", fontSize: 13 }}>
              Real-time view of all creator video submissions
            </p>
          </div>
          <Link href="/upload">
            <button className="btn-primary" style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span>↑</span> Submit Video
            </button>
          </Link>
        </div>

        {loading ? (
          <div style={{ color: "var(--text3)", textAlign: "center", padding: 60 }}>Loading...</div>
        ) : (
          <>
            {/* KPI Row */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16, marginBottom: 24 }}>
              <StatCard label="Total Submissions" value={stats?.overall.total ?? 0} sub="All time" />
              <StatCard label="Auto Approved" value={stats?.overall.approved ?? 0} color="var(--green)" sub={`${stats?.overall.automationRate ?? 0}% automation rate`} />
              <StatCard label="Review Queue" value={stats?.overall.review ?? 0} color="var(--amber)" sub="Needs human review" />
              <StatCard label="Auto Rejected" value={stats?.overall.rejected ?? 0} color="var(--red)" sub="Critical issues" />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16, marginBottom: 24 }}>
              <StatCard label="Avg QC Score" value={`${stats?.overall.avgQcScore ?? 0}`} sub="Out of 100" color="var(--accent2)" />
              <StatCard label="Goodness Score" value={`${stats?.overall.avgGoodnessScore ?? 0}`} sub="Content quality" color="var(--cyan)" />
              <StatCard label="Est. Cost (5k videos)" value={`$${(5000 * (stats?.overall.costPerVideo ?? 0.008)).toFixed(0)}`} sub={`~$${stats?.overall.costPerVideo ?? 0.008}/video`} />
              <StatCard label="Human Effort Saved" value={`${stats?.overall.automationRate ?? 0}%`} sub="Videos auto-decided" color="var(--green)" />
            </div>

            {/* Charts row */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 24 }}>
              {/* Pie */}
              <div className="card">
                <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 16, color: "var(--text2)" }}>Decision breakdown</div>
                {pieData.length === 0 ? (
                  <div style={{ textAlign: "center", color: "var(--text3)", padding: "40px 0" }}>
                    No submissions yet.<br/>
                    <Link href="/upload" style={{ color: "var(--accent2)" }}>Submit a video →</Link>
                  </div>
                ) : (
                  <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
                    <ResponsiveContainer width={160} height={160}>
                      <PieChart>
                        <Pie data={pieData} cx={75} cy={75} innerRadius={45} outerRadius={75} paddingAngle={3} dataKey="value">
                          {pieData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                        </Pie>
                      </PieChart>
                    </ResponsiveContainer>
                    <div style={{ flex: 1 }}>
                      {pieData.map((d) => (
                        <div key={d.name} style={{ display: "flex", justifyContent: "space-between", marginBottom: 8, fontSize: 13 }}>
                          <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            <span style={{ width: 8, height: 8, borderRadius: 2, background: d.color, display: "inline-block" }} />
                            {d.name}
                          </span>
                          <span style={{ fontWeight: 500 }}>{d.value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Bar chart */}
              <div className="card">
                <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 16, color: "var(--text2)" }}>By campaign</div>
                {campaignData.length === 0 || campaignData.every(c => c.approved + c.rejected + c.review === 0) ? (
                  <div style={{ textAlign: "center", color: "var(--text3)", padding: "40px 0" }}>No data yet</div>
                ) : (
                  <ResponsiveContainer width="100%" height={160}>
                    <BarChart data={campaignData} barSize={12}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                      <XAxis dataKey="name" tick={{ fill: "var(--text3)", fontSize: 11 }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fill: "var(--text3)", fontSize: 11 }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={{ background: "var(--bg3)", border: "1px solid var(--border2)", borderRadius: 8, fontSize: 12 }} />
                      <Bar dataKey="approved" fill="#22c55e" radius={[3, 3, 0, 0]} />
                      <Bar dataKey="review" fill="#f59e0b" radius={[3, 3, 0, 0]} />
                      <Bar dataKey="rejected" fill="#ef4444" radius={[3, 3, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            {/* Avg Score cards */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16, marginBottom: 24 }}>
              {stats?.byCampaign.map((c) => (
                <div key={c.campaignId} className="card" style={{ display: "flex", alignItems: "center", gap: 16 }}>
                  <div style={{ position: "relative" }}>
                    <ScoreRing score={c.avgScore} size={64} color={c.avgScore >= 75 ? "#22c55e" : c.avgScore >= 40 ? "#f59e0b" : "#ef4444"} />
                    <div style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%,-50%)", fontSize: 13, fontWeight: 600, color: "var(--text)" }}>{c.avgScore}</div>
                  </div>
                  <div>
                    <div style={{ fontWeight: 500, fontSize: 13 }}>{c.campaignName}</div>
                    <div style={{ fontSize: 11, color: "var(--text3)", marginTop: 2 }}>{c.total} videos · avg score</div>
                  </div>
                </div>
              ))}
            </div>

            {/* Recent submissions */}
            <div className="card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                <div style={{ fontSize: 13, fontWeight: 500, color: "var(--text2)" }}>Recent submissions</div>
                <Link href="/videos" style={{ fontSize: 12, color: "var(--accent2)", textDecoration: "none" }}>View all →</Link>
              </div>
              {submissions.length === 0 ? (
                <div style={{ textAlign: "center", color: "var(--text3)", padding: "32px 0" }}>No submissions yet. <Link href="/upload" style={{ color: "var(--accent2)" }}>Submit the first video →</Link></div>
              ) : (
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                  <thead>
                    <tr style={{ borderBottom: "1px solid var(--border)" }}>
                      {["Creator", "Campaign", "Type", "QC Score", "Goodness", "Status", "Time"].map((h) => (
                        <th key={h} style={{ textAlign: "left", padding: "6px 12px", fontSize: 11, color: "var(--text3)", fontWeight: 500, textTransform: "uppercase", letterSpacing: "0.05em" }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {submissions.map((s) => (
                      <tr key={s.id} style={{ borderBottom: "1px solid var(--border)" }}>
                        <td style={{ padding: "10px 12px", fontSize: 13 }}>{s.creatorName}</td>
                        <td style={{ padding: "10px 12px", fontSize: 12, color: "var(--text2)" }}>{s.campaignName}</td>
                        <td style={{ padding: "10px 12px", fontSize: 12, color: "var(--text3)", textTransform: "uppercase", letterSpacing: "0.04em" }}>{s.deliverableType}</td>
                        <td style={{ padding: "10px 12px", fontFamily: "Space Mono, monospace", fontSize: 13, color: s.qcScore !== null ? (s.qcScore >= 75 ? "var(--green)" : s.qcScore >= 40 ? "var(--amber)" : "var(--red)") : "var(--text3)" }}>
                          {s.qcScore !== null ? s.qcScore : "—"}
                        </td>
                        <td style={{ padding: "10px 12px", fontFamily: "Space Mono, monospace", fontSize: 13, color: "var(--cyan)" }}>
                          {s.goodnessScore !== null ? s.goodnessScore : "—"}
                        </td>
                        <td style={{ padding: "10px 12px" }}>
                          <span className={`badge badge-${s.status}`}>{s.status}</span>
                        </td>
                        <td style={{ padding: "10px 12px", fontSize: 11, color: "var(--text3)" }}>
                          {new Date(s.submittedAt).toLocaleTimeString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
