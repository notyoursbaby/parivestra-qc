"use client";
import { useEffect, useState } from "react";
import Sidebar from "@/components/Sidebar";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, LineChart, Line, Legend
} from "recharts";

export default function ReportsPage() {
  const [stats, setStats] = useState<any>(null);

  useEffect(() => {
    fetch("/api/stats").then(r => r.json()).then(setStats);
  }, []);

  const costAt5k = 40;    // $40 for 5000 videos (Groq free + Gemini free ≈ $0.008/video)
  const manualCostAt5k = 5000 * 2.5; // $2.5/video manual review estimate
  const savings = manualCostAt5k - costAt5k;

  const costBreakdown = [
    { name: "Groq Whisper\n(Transcription)", cost: 0.0, note: "Free tier — 28hrs audio/day" },
    { name: "Gemini Flash\n(Vision)", cost: 0.00035, note: "Free tier — 1500 req/day" },
    { name: "LLaMA via Groq\n(Analysis)", cost: 0.0, note: "Free tier — 14400 req/day" },
    { name: "Vercel\n(Hosting)", cost: 0.0, note: "Free tier" },
    { name: "Storage\n(Temp files)", cost: 0.0005, note: "In-memory, no persistent storage" },
  ];

  const volumeData = [
    { videos: 100, manual: 250, automated: 0.8 },
    { videos: 500, manual: 1250, automated: 4 },
    { videos: 1000, manual: 2500, automated: 8 },
    { videos: 2000, manual: 5000, automated: 16 },
    { videos: 5000, manual: 12500, automated: 40 },
    { videos: 10000, manual: 25000, automated: 80 },
  ];

  const automationData = [
    { category: "Auto Approved (score ≥78)", pct: 55, color: "#22c55e" },
    { category: "Auto Rejected (score ≤35)", pct: 20, color: "#ef4444" },
    { category: "Human Review (35–78)", pct: 25, color: "#f59e0b" },
  ];

  return (
    <div style={{ display: "flex", minHeight: "100vh" }}>
      <Sidebar />
      <main style={{ marginLeft: 220, flex: 1, padding: "28px 32px", maxWidth: "calc(100vw - 220px)" }}>
        <h1 style={{ margin: "0 0 4px", fontSize: 22, fontWeight: 600 }}>Reports & Cost Analysis</h1>
        <p style={{ margin: "0 0 28px", color: "var(--text3)", fontSize: 13 }}>
          Cost model, automation rates, and campaign-level analytics for 5,000 videos
        </p>

        {/* Cost hero cards */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16, marginBottom: 24 }}>
          {[
            { label: "Cost per video (AI)", value: "~$0.008", sub: "Groq + Gemini free tier", color: "var(--green)" },
            { label: "Total: 5,000 videos", value: "$40", sub: "vs $12,500 manual", color: "var(--green)" },
            { label: "Cost savings (5k)", value: `$${savings.toLocaleString()}`, sub: "99.7% cost reduction", color: "var(--cyan)" },
            { label: "Expected automation", value: "75–80%", sub: "No human needed", color: "var(--accent2)" },
          ].map(c => (
            <div key={c.label} className="card">
              <div style={{ fontSize: 11, color: "var(--text3)", textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 8 }}>{c.label}</div>
              <div style={{ fontSize: 28, fontWeight: 700, color: c.color, lineHeight: 1, marginBottom: 4 }}>{c.value}</div>
              <div style={{ fontSize: 12, color: "var(--text3)" }}>{c.sub}</div>
            </div>
          ))}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 24 }}>
          {/* Cost comparison chart */}
          <div className="card">
            <div style={{ fontSize: 13, fontWeight: 500, color: "var(--text2)", marginBottom: 4 }}>Manual vs AI cost at scale ($)</div>
            <div style={{ fontSize: 11, color: "var(--text3)", marginBottom: 16 }}>Manual ≈ $2.50/video · AI ≈ $0.008/video</div>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={volumeData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="videos" tick={{ fill: "var(--text3)", fontSize: 11 }} axisLine={false} tickLine={false} label={{ value: "Videos", position: "insideBottom", offset: -2, fill: "var(--text3)", fontSize: 11 }} />
                <YAxis tick={{ fill: "var(--text3)", fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: "var(--bg3)", border: "1px solid var(--border2)", borderRadius: 8, fontSize: 12 }}
                  formatter={(val: any, name: string) => [`$${val}`, name === "manual" ? "Manual cost" : "AI cost"]} />
                <Legend formatter={(v) => v === "manual" ? "Manual" : "AI (Parivestra)"} wrapperStyle={{ fontSize: 12, color: "var(--text2)" }} />
                <Line type="monotone" dataKey="manual" stroke="#ef4444" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="automated" stroke="#22c55e" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Automation breakdown */}
          <div className="card">
            <div style={{ fontSize: 13, fontWeight: 500, color: "var(--text2)", marginBottom: 16 }}>Automation breakdown (expected)</div>
            {automationData.map(d => (
              <div key={d.category} style={{ marginBottom: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5, fontSize: 12 }}>
                  <span style={{ color: "var(--text2)" }}>{d.category}</span>
                  <span style={{ fontWeight: 600, fontFamily: "Space Mono, monospace", color: d.color }}>{d.pct}%</span>
                </div>
                <div style={{ height: 8, borderRadius: 4, background: "var(--bg3)", overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${d.pct}%`, borderRadius: 4, background: d.color, transition: "width 0.8s ease" }} />
                </div>
              </div>
            ))}
            <div style={{ marginTop: 16, padding: "10px 12px", background: "var(--bg3)", borderRadius: 8, fontSize: 12, color: "var(--text2)" }}>
              <strong style={{ color: "var(--green)" }}>75–80%</strong> of videos handled without any human involvement.
              Only ~25% go to human review — reducing a 5,000-video workload to ~1,250 reviews.
            </div>
          </div>
        </div>

        {/* Detailed cost table */}
        <div className="card" style={{ marginBottom: 24 }}>
          <div style={{ fontSize: 13, fontWeight: 500, color: "var(--text2)", marginBottom: 16 }}>Cost per video breakdown</div>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ borderBottom: "1px solid var(--border)" }}>
                {["Component", "Service", "Cost/Video", "At 5,000 videos", "Free Tier Limit", "Notes"].map(h => (
                  <th key={h} style={{ textAlign: "left", padding: "8px 12px", fontSize: 11, color: "var(--text3)", fontWeight: 500, textTransform: "uppercase", letterSpacing: "0.05em" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[
                { comp: "Audio transcription", service: "Groq Whisper", cost: "$0.000", at5k: "$0", limit: "28 hrs audio/day", notes: "Free tier — zero cost" },
                { comp: "AI transcript analysis", service: "Groq LLaMA 3.1 8B", cost: "$0.000", at5k: "$0", limit: "14,400 req/day", notes: "Free tier — zero cost" },
                { comp: "Visual frame analysis", service: "Gemini 1.5 Flash", cost: "$0.001", at5k: "$3.50", limit: "1,500 req/day", notes: "3 frames/video × $0.00035" },
                { comp: "Video processing", service: "FFmpeg (self-hosted)", cost: "$0.000", at5k: "$0", limit: "Unlimited", notes: "Open source, server CPU" },
                { comp: "Hosting & API", service: "Vercel Free", cost: "$0.000", at5k: "$0", limit: "100GB bandwidth", notes: "Free tier sufficient" },
                { comp: "Storage (temp)", service: "OS tmpfs", cost: "$0.000", at5k: "$0", limit: "Server RAM", notes: "In-memory, no cost" },
                { comp: "WhatsApp intake", service: "Twilio (sandbox)", cost: "$0.005", at5k: "$25", limit: "Free sandbox", notes: "Or use WA Business API free" },
                { comp: "Creator feedback", service: "Twilio/email", cost: "$0.002", at5k: "$10", limit: "Trial credits", notes: "SMS/WhatsApp reply" },
              ].map((row, i) => (
                <tr key={i} style={{ borderBottom: "1px solid var(--border)" }}>
                  <td style={{ padding: "10px 12px", fontSize: 13, fontWeight: 500 }}>{row.comp}</td>
                  <td style={{ padding: "10px 12px", fontSize: 12, color: "var(--accent2)" }}>{row.service}</td>
                  <td style={{ padding: "10px 12px", fontFamily: "Space Mono, monospace", fontSize: 13, color: "var(--green)" }}>{row.cost}</td>
                  <td style={{ padding: "10px 12px", fontFamily: "Space Mono, monospace", fontSize: 13 }}>{row.at5k}</td>
                  <td style={{ padding: "10px 12px", fontSize: 12, color: "var(--text3)" }}>{row.limit}</td>
                  <td style={{ padding: "10px 12px", fontSize: 12, color: "var(--text2)" }}>{row.notes}</td>
                </tr>
              ))}
              <tr style={{ background: "rgba(34,197,94,0.06)", borderTop: "2px solid rgba(34,197,94,0.2)" }}>
                <td colSpan={2} style={{ padding: "12px", fontWeight: 700, fontSize: 14 }}>TOTAL (AI automation)</td>
                <td style={{ padding: "12px", fontFamily: "Space Mono, monospace", fontWeight: 700, color: "var(--green)", fontSize: 14 }}>~$0.008</td>
                <td style={{ padding: "12px", fontFamily: "Space Mono, monospace", fontWeight: 700, color: "var(--green)", fontSize: 14 }}>~$38.50</td>
                <td colSpan={2} style={{ padding: "12px", fontSize: 12, color: "var(--text3)" }}>vs $12,500 manual @ $2.50/video</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Campaign stats */}
        {stats?.byCampaign && (
          <div className="card" style={{ marginBottom: 24 }}>
            <div style={{ fontSize: 13, fontWeight: 500, color: "var(--text2)", marginBottom: 16 }}>Campaign-level report</div>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid var(--border)" }}>
                  {["Campaign", "Total", "Approved", "Review", "Rejected", "Avg Score", "Pass Rate"].map(h => (
                    <th key={h} style={{ textAlign: "left", padding: "8px 12px", fontSize: 11, color: "var(--text3)", fontWeight: 500, textTransform: "uppercase", letterSpacing: "0.05em" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {stats.byCampaign.map((c: any) => {
                  const passRate = c.total ? Math.round((c.approved / c.total) * 100) : 0;
                  return (
                    <tr key={c.campaignId} style={{ borderBottom: "1px solid var(--border)" }}>
                      <td style={{ padding: "10px 12px", fontSize: 13, fontWeight: 500 }}>{c.campaignName}</td>
                      <td style={{ padding: "10px 12px", fontSize: 13 }}>{c.total}</td>
                      <td style={{ padding: "10px 12px", fontSize: 13, color: "var(--green)" }}>{c.approved}</td>
                      <td style={{ padding: "10px 12px", fontSize: 13, color: "var(--amber)" }}>{c.review}</td>
                      <td style={{ padding: "10px 12px", fontSize: 13, color: "var(--red)" }}>{c.rejected}</td>
                      <td style={{ padding: "10px 12px", fontFamily: "Space Mono, monospace", fontSize: 13, color: c.avgScore >= 75 ? "var(--green)" : c.avgScore >= 40 ? "var(--amber)" : "var(--red)" }}>
                        {c.avgScore || "—"}
                      </td>
                      <td style={{ padding: "10px 12px", fontSize: 13, color: passRate >= 60 ? "var(--green)" : "var(--amber)" }}>
                        {c.total ? `${passRate}%` : "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Key risks */}
        <div className="card">
          <div style={{ fontSize: 13, fontWeight: 500, color: "var(--text2)", marginBottom: 16 }}>Key risks & edge cases handled</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            {[
              { risk: "API rate limits (Groq/Gemini)", mitigation: "Fallback to local keyword analysis if API fails. Queue videos for retry.", severity: "medium" },
              { risk: "Non-English creator videos", mitigation: "Groq Whisper auto-detects language. LLaMA handles multilingual content.", severity: "low" },
              { risk: "Silent / no-audio videos", mitigation: "Transcript step skipped gracefully. Visual analysis still runs.", severity: "low" },
              { risk: "Corrupt or unsupported video format", mitigation: "Try/catch around FFmpeg. Falls back to review queue with error flag.", severity: "medium" },
              { risk: "AI false positives (wrong rejection)", mitigation: "Conservative thresholds. All rejections at <35 only. Review zone is wide (35–78).", severity: "high" },
              { risk: "Competitor name in context (not promotion)", mitigation: "LLaMA analyses context, not just keyword match. Lower severity if contextual.", severity: "medium" },
              { risk: "Large video files (>500MB)", mitigation: "File size limit enforced on upload. WhatsApp already limits to 64MB.", severity: "low" },
              { risk: "Creator gaming the system", mitigation: "Visual analysis checks actual product presence, not just audio claims.", severity: "medium" },
            ].map((item, i) => (
              <div key={i} style={{ padding: "12px 14px", background: "var(--bg3)", borderRadius: 8, borderLeft: `3px solid ${item.severity === "high" ? "var(--red)" : item.severity === "medium" ? "var(--amber)" : "var(--green)"}` }}>
                <div style={{ fontWeight: 500, fontSize: 12, color: "var(--text)", marginBottom: 4 }}>⚠ {item.risk}</div>
                <div style={{ fontSize: 12, color: "var(--text3)", lineHeight: 1.6 }}>{item.mitigation}</div>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
