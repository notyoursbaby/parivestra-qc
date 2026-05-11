"use client";
import { useEffect, useState } from "react";
import Sidebar from "@/components/Sidebar";

const DEFAULT_FORM = {
  name: "", brand: "", brief: "",
  requiredMentions: "", bannedWords: "", requiredHashtags: "",
  minDurationSec: 15, maxDurationSec: 60,
  deliverableTypes: ["reel"],
};

export default function CampaignsPage() {
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(DEFAULT_FORM);
  const [saving, setSaving] = useState(false);
  const [selected, setSelected] = useState<any | null>(null);

  const load = () => fetch("/api/campaigns").then(r => r.json()).then(setCampaigns);
  useEffect(() => { load(); }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    await fetch("/api/campaigns", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        requiredMentions: form.requiredMentions.split(",").map(s => s.trim()).filter(Boolean),
        bannedWords: form.bannedWords.split(",").map(s => s.trim()).filter(Boolean),
        requiredHashtags: form.requiredHashtags.split(",").map(s => s.trim()).filter(Boolean),
      }),
    });
    setSaving(false);
    setShowForm(false);
    setForm(DEFAULT_FORM);
    load();
  };

  return (
    <div style={{ display: "flex", minHeight: "100vh" }}>
      <Sidebar />
      <main style={{ marginLeft: 220, flex: 1, padding: "28px 32px" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 600 }}>Campaigns</h1>
            <p style={{ margin: "4px 0 0", color: "var(--text3)", fontSize: 13 }}>Manage campaign briefs and QC rules</p>
          </div>
          <button className="btn-primary" onClick={() => setShowForm(!showForm)}>
            {showForm ? "Cancel" : "+ New Campaign"}
          </button>
        </div>

        {/* Create form */}
        {showForm && (
          <div className="card fade-up" style={{ marginBottom: 24, borderColor: "rgba(99,102,241,0.3)" }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: "var(--accent2)", marginBottom: 20 }}>New Campaign</div>
            <form onSubmit={handleCreate}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 14 }}>
                <div><label>Campaign Name *</label><input required placeholder="e.g. Summer Glow 2025" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
                <div><label>Brand *</label><input required placeholder="e.g. Lakme" value={form.brand} onChange={e => setForm({ ...form, brand: e.target.value })} /></div>
              </div>
              <div style={{ marginBottom: 14 }}>
                <label>Campaign Brief *</label>
                <textarea required placeholder="Full brief — what creators must show/say, rules, goals..." value={form.brief} onChange={e => setForm({ ...form, brief: e.target.value })} rows={4} />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 14, marginBottom: 14 }}>
                <div><label>Required Mentions (comma-separated)</label><input placeholder="brand name, product name" value={form.requiredMentions} onChange={e => setForm({ ...form, requiredMentions: e.target.value })} /></div>
                <div><label>Banned Words/Brands (comma-separated)</label><input placeholder="competitor1, competitor2" value={form.bannedWords} onChange={e => setForm({ ...form, bannedWords: e.target.value })} /></div>
                <div><label>Required Hashtags (comma-separated)</label><input placeholder="#Brand, #Campaign" value={form.requiredHashtags} onChange={e => setForm({ ...form, requiredHashtags: e.target.value })} /></div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 20 }}>
                <div><label>Min Duration (seconds)</label><input type="number" min={5} max={600} value={form.minDurationSec} onChange={e => setForm({ ...form, minDurationSec: +e.target.value })} /></div>
                <div><label>Max Duration (seconds)</label><input type="number" min={5} max={600} value={form.maxDurationSec} onChange={e => setForm({ ...form, maxDurationSec: +e.target.value })} /></div>
              </div>
              <button type="submit" className="btn-primary" disabled={saving}>{saving ? "Creating..." : "Create Campaign"}</button>
            </form>
          </div>
        )}

        {/* Campaign list */}
        <div style={{ display: "grid", gridTemplateColumns: selected ? "1fr 380px" : "repeat(auto-fill, minmax(320px, 1fr))", gap: 16 }}>
          <div style={{ display: "grid", gridTemplateColumns: selected ? "1fr" : "repeat(auto-fill, minmax(320px, 1fr))", gap: 16 }}>
            {campaigns.map(c => (
              <div key={c.id} className="card" onClick={() => setSelected(selected?.id === c.id ? null : c)}
                style={{ cursor: "pointer", border: selected?.id === c.id ? "1px solid rgba(99,102,241,0.4)" : "1px solid var(--border)", transition: "border-color 0.15s" }}>
                <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 10 }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{c.name}</div>
                    <div style={{ fontSize: 12, color: "var(--accent2)", marginTop: 2 }}>{c.brand}</div>
                  </div>
                  <div style={{ fontSize: 11, color: "var(--text3)" }}>{c.deliverableTypes?.join(", ")}</div>
                </div>
                <div style={{ fontSize: 12, color: "var(--text2)", lineHeight: 1.6, marginBottom: 12 }}>{c.brief.slice(0, 120)}...</div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {c.requiredMentions?.slice(0, 3).map((m: string) => (
                    <span key={m} style={{ padding: "2px 8px", borderRadius: 4, background: "rgba(34,197,94,0.08)", color: "var(--green)", fontSize: 11, border: "1px solid rgba(34,197,94,0.2)" }}>✓ {m}</span>
                  ))}
                  {c.bannedWords?.slice(0, 2).map((w: string) => (
                    <span key={w} style={{ padding: "2px 8px", borderRadius: 4, background: "rgba(239,68,68,0.08)", color: "var(--red)", fontSize: 11, border: "1px solid rgba(239,68,68,0.2)" }}>✗ {w}</span>
                  ))}
                </div>
                <div style={{ marginTop: 10, fontSize: 11, color: "var(--text3)" }}>
                  Duration: {c.minDurationSec}–{c.maxDurationSec}s
                </div>
              </div>
            ))}
          </div>

          {selected && (
            <div className="card fade-up" style={{ alignSelf: "start", position: "sticky", top: 20 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 16 }}>
                <div style={{ fontWeight: 600, fontSize: 15 }}>{selected.name}</div>
                <button onClick={() => setSelected(null)} style={{ background: "none", border: "none", color: "var(--text3)", cursor: "pointer", fontSize: 18 }}>×</button>
              </div>
              <div style={{ fontSize: 12, color: "var(--accent2)", marginBottom: 12 }}>{selected.brand}</div>
              <div style={{ fontSize: 12, color: "var(--text2)", lineHeight: 1.7, marginBottom: 14 }}>{selected.brief}</div>

              <div style={{ marginBottom: 12 }}>
                <div style={{ fontSize: 11, color: "var(--text3)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 6 }}>Required Mentions</div>
                <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                  {selected.requiredMentions?.map((m: string) => <span key={m} style={{ padding: "2px 8px", borderRadius: 4, background: "rgba(34,197,94,0.08)", color: "var(--green)", fontSize: 11 }}>{m}</span>)}
                </div>
              </div>
              <div style={{ marginBottom: 12 }}>
                <div style={{ fontSize: 11, color: "var(--text3)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 6 }}>Banned Words</div>
                <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                  {selected.bannedWords?.map((w: string) => <span key={w} style={{ padding: "2px 8px", borderRadius: 4, background: "rgba(239,68,68,0.08)", color: "var(--red)", fontSize: 11 }}>{w}</span>)}
                </div>
              </div>
              <div>
                <div style={{ fontSize: 11, color: "var(--text3)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 6 }}>Required Hashtags</div>
                <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                  {selected.requiredHashtags?.map((h: string) => <span key={h} style={{ padding: "2px 8px", borderRadius: 4, background: "rgba(6,182,212,0.08)", color: "var(--cyan)", fontSize: 11 }}>{h}</span>)}
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
