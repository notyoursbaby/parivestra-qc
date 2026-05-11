"use client";
import { useEffect, useState, useRef } from "react";
import Sidebar from "@/components/Sidebar";
import { useRouter } from "next/navigation";

interface Campaign {
  id: string; name: string; brand: string; brief: string;
  deliverableTypes: string[]; minDurationSec: number; maxDurationSec: number;
}

export default function UploadPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [form, setForm] = useState({ creatorName: "", creatorPhone: "", campaignId: "", deliverableType: "reel" });
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ id: string; status: string } | null>(null);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  useEffect(() => { fetch("/api/campaigns").then(r => r.json()).then(setCampaigns); }, []);

  const selectedCampaign = campaigns.find(c => c.id === form.campaignId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.creatorName || !form.campaignId) { setError("Please fill all required fields."); return; }
    setError(""); setSubmitting(true);

    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => fd.append(k, v));
    if (file) fd.append("video", file);

    const res = await fetch("/api/submit", { method: "POST", body: fd });
    const data = await res.json();
    setSubmitting(false);

    if (!res.ok) { setError(data.error || "Submission failed"); return; }
    setResult(data);
  };

  if (result) {
    return (
      <div style={{ display: "flex", minHeight: "100vh" }}>
        <Sidebar />
        <main style={{ marginLeft: 220, flex: 1, display: "flex", alignItems: "center", justifyContent: "center", padding: 32 }}>
          <div className="card" style={{ maxWidth: 480, width: "100%", textAlign: "center", padding: 40 }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>⏳</div>
            <h2 style={{ margin: "0 0 8px", color: "var(--text)" }}>Video Submitted!</h2>
            <p style={{ color: "var(--text2)", marginBottom: 8 }}>
              AI QC pipeline is running. This takes 15-60 seconds.
            </p>
            <div style={{ fontFamily: "Space Mono, monospace", fontSize: 11, color: "var(--text3)", marginBottom: 24, padding: "8px 12px", background: "var(--bg3)", borderRadius: 6, display: "inline-block" }}>
              ID: {result.id}
            </div>
            <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
              <button className="btn-primary" onClick={() => { setResult(null); setFile(null); setForm({ creatorName: "", creatorPhone: "", campaignId: "", deliverableType: "reel" }); }}>
                Submit Another
              </button>
              <button className="btn-secondary" onClick={() => router.push("/videos")}>
                View All Videos
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", minHeight: "100vh" }}>
      <Sidebar />
      <main style={{ marginLeft: 220, flex: 1, padding: "28px 32px" }}>
        <div style={{ maxWidth: 680 }}>
          <h1 style={{ margin: "0 0 4px", fontSize: 22, fontWeight: 600 }}>Submit Creator Video</h1>
          <p style={{ margin: "0 0 28px", color: "var(--text3)", fontSize: 13 }}>
            Upload a creator video to run it through the AI QC pipeline instantly.
          </p>

          <form onSubmit={handleSubmit}>
            {/* Creator info */}
            <div className="card" style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: "var(--accent2)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 16 }}>
                Creator Info
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                <div>
                  <label>Creator Name *</label>
                  <input placeholder="e.g. Priya Sharma" value={form.creatorName} onChange={e => setForm({ ...form, creatorName: e.target.value })} required />
                </div>
                <div>
                  <label>WhatsApp / Phone</label>
                  <input placeholder="+91 9876543210" value={form.creatorPhone} onChange={e => setForm({ ...form, creatorPhone: e.target.value })} />
                </div>
              </div>
            </div>

            {/* Campaign */}
            <div className="card" style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: "var(--accent2)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 16 }}>
                Campaign & Deliverable
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 14 }}>
                <div>
                  <label>Campaign *</label>
                  <select value={form.campaignId} onChange={e => setForm({ ...form, campaignId: e.target.value })} required>
                    <option value="">Select campaign...</option>
                    {campaigns.map(c => <option key={c.id} value={c.id}>{c.name} — {c.brand}</option>)}
                  </select>
                </div>
                <div>
                  <label>Deliverable Type *</label>
                  <select value={form.deliverableType} onChange={e => setForm({ ...form, deliverableType: e.target.value })}>
                    <option value="reel">Instagram Reel</option>
                    <option value="short">YouTube Short</option>
                    <option value="youtube">YouTube Video</option>
                    <option value="story">Story</option>
                    <option value="post">Post</option>
                  </select>
                </div>
              </div>
              {selectedCampaign && (
                <div style={{ padding: "12px 14px", background: "var(--bg3)", borderRadius: 8, border: "1px solid var(--border)" }}>
                  <div style={{ fontSize: 11, color: "var(--text3)", marginBottom: 4 }}>Campaign brief preview</div>
                  <div style={{ fontSize: 12, color: "var(--text2)", lineHeight: 1.6 }}>{selectedCampaign.brief.slice(0, 200)}...</div>
                  <div style={{ marginTop: 8, fontSize: 11, color: "var(--text3)" }}>
                    Duration: {selectedCampaign.minDurationSec}–{selectedCampaign.maxDurationSec}s
                  </div>
                </div>
              )}
            </div>

            {/* Video upload */}
            <div className="card" style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: "var(--accent2)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 16 }}>
                Video File
              </div>
              <div
                onDragOver={e => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={e => {
                  e.preventDefault(); setDragging(false);
                  const f = e.dataTransfer.files[0];
                  if (f && f.type.startsWith("video/")) setFile(f);
                }}
                onClick={() => fileRef.current?.click()}
                style={{
                  border: `2px dashed ${dragging ? "var(--accent)" : "var(--border2)"}`,
                  borderRadius: 10, padding: "32px 20px", textAlign: "center",
                  cursor: "pointer", transition: "all 0.2s",
                  background: dragging ? "rgba(99,102,241,0.05)" : "transparent",
                }}
              >
                <input ref={fileRef} type="file" accept="video/*" style={{ display: "none" }}
                  onChange={e => { const f = e.target.files?.[0]; if (f) setFile(f); }} />
                {file ? (
                  <div>
                    <div style={{ fontSize: 24, marginBottom: 8 }}>🎬</div>
                    <div style={{ fontWeight: 500, color: "var(--text)" }}>{file.name}</div>
                    <div style={{ fontSize: 12, color: "var(--text3)", marginTop: 4 }}>
                      {(file.size / 1024 / 1024).toFixed(1)} MB
                    </div>
                    <button type="button" onClick={e => { e.stopPropagation(); setFile(null); }}
                      style={{ marginTop: 8, fontSize: 11, color: "var(--red)", background: "none", border: "none", cursor: "pointer" }}>
                      Remove
                    </button>
                  </div>
                ) : (
                  <div>
                    <div style={{ fontSize: 32, marginBottom: 8, opacity: 0.4 }}>↑</div>
                    <div style={{ color: "var(--text2)", marginBottom: 4 }}>Drag & drop video or click to browse</div>
                    <div style={{ fontSize: 12, color: "var(--text3)" }}>MP4, MOV, AVI · Max 500MB</div>
                    <div style={{ marginTop: 8, fontSize: 11, color: "var(--text3)" }}>
                      Or submit without video to run a <strong style={{ color: "var(--accent2)" }}>demo analysis</strong>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* What gets checked */}
            <div className="card" style={{ marginBottom: 20, background: "var(--bg3)" }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text2)", marginBottom: 12 }}>
                What the AI checks automatically
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                {[
                  "🎤 Transcribes audio (Groq Whisper)",
                  "🏷️ Brand/product mention detection",
                  "🚫 Competitor brand detection",
                  "⚠️ Profanity filter",
                  "🎬 Aspect ratio & duration check",
                  "👁️ Visual frame analysis (Gemini)",
                  "📊 QC score + goodness score",
                  "✅ Auto-approve / reject / review",
                ].map(item => (
                  <div key={item} style={{ fontSize: 12, color: "var(--text2)", display: "flex", alignItems: "flex-start", gap: 6 }}>
                    <span>{item.split(" ")[0]}</span>
                    <span style={{ color: "var(--text3)" }}>{item.split(" ").slice(1).join(" ")}</span>
                  </div>
                ))}
              </div>
            </div>

            {error && (
              <div style={{ padding: "10px 14px", background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.25)", borderRadius: 8, color: "var(--red)", fontSize: 13, marginBottom: 16 }}>
                {error}
              </div>
            )}

            <button type="submit" className="btn-primary" disabled={submitting} style={{ width: "100%", padding: "14px" }}>
              {submitting ? (
                <span className="pulse">⚙️ Submitting & Starting QC Analysis...</span>
              ) : (
                "Submit for QC Analysis →"
              )}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
