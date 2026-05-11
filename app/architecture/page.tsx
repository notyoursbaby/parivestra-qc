"use client";
import Sidebar from "@/components/Sidebar";

export default function ArchitecturePage() {
  return (
    <div style={{ display: "flex", minHeight: "100vh" }}>
      <Sidebar />
      <main style={{ marginLeft: 220, flex: 1, padding: "28px 40px", maxWidth: 960 }}>
        <h1 style={{ margin: "0 0 4px", fontSize: 22, fontWeight: 600 }}>System Design & Architecture</h1>
        <p style={{ margin: "0 0 32px", color: "var(--text3)", fontSize: 13 }}>
          Full workflow, tech stack, QC logic, and scoring methodology
        </p>

        {/* Workflow */}
        <Section title="Proposed Workflow">
          <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
            {[
              { step: "01", title: "Creator Submits Video", desc: "Creator shares video via WhatsApp (Twilio WA Business API webhook) or via this web upload link. They tag their campaign and deliverable type. Phone number maps them to campaign automatically.", icon: "📱" },
              { step: "02", title: "Video Intake & Mapping", desc: "System receives video → stores temporarily → maps to creator profile, campaign brief, and deliverable type. Submission ID generated. Creator gets an instant 'Received' WhatsApp reply.", icon: "🗂️" },
              { step: "03", title: "Video Processing (FFmpeg)", desc: "FFmpeg extracts: (a) audio track as MP3 for transcription, (b) 3 key frames (10%, 50%, 85% of duration), (c) metadata: duration, resolution, aspect ratio, FPS.", icon: "⚙️" },
              { step: "04", title: "Audio Transcription (Groq Whisper)", desc: "Groq Whisper Large V3 Turbo transcribes the audio to text. Language auto-detected. Free tier: 28hrs/day. Output: full transcript + timestamps.", icon: "🎤" },
              { step: "05", title: "AI Transcript Analysis (LLaMA via Groq)", desc: "LLaMA 3.1 8B analyses transcript against campaign brief. Checks: brand mention, competitor mention, profanity, wrong claims, hashtags, tone. Returns structured JSON flags.", icon: "🧠" },
              { step: "06", title: "Visual Frame Analysis (Gemini Flash)", desc: "3 video frames sent to Gemini 1.5 Flash. Checks: product/brand visible, competitor product visible, video quality, lighting, scene appropriateness.", icon: "👁️" },
              { step: "07", title: "Format Validation", desc: "Local checks: duration within brief limits, aspect ratio matches deliverable type (9:16 for Reels, 16:9 for YouTube), file not corrupt.", icon: "📐" },
              { step: "08", title: "Score Computation", desc: "QC Score (0–100): weighted average across all checks. Goodness Score: % of checks passed. See scoring methodology below.", icon: "📊" },
              { step: "09", title: "Auto Decision", desc: "Score ≥78 + no high-severity flags → Auto Approved. Score ≤35 or competitor/profanity flag → Auto Rejected. Between 35–78 → Human Review queue.", icon: "✅" },
              { step: "10", title: "Creator Feedback", desc: "WhatsApp reply sent automatically: Approved → celebration message + go-live instructions. Rejected → specific list of issues + fix instructions. Review → 'Under review' message.", icon: "💬" },
            ].map((s, i) => (
              <div key={i} style={{ display: "flex", gap: 0 }}>
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginRight: 16 }}>
                  <div style={{ width: 36, height: 36, borderRadius: "50%", background: "rgba(99,102,241,0.15)", border: "1px solid rgba(99,102,241,0.3)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontFamily: "Space Mono, monospace", color: "var(--accent2)", fontWeight: 700, flexShrink: 0 }}>{s.step}</div>
                  {i < 9 && <div style={{ width: 1, flex: 1, background: "var(--border)", minHeight: 20, margin: "4px 0" }} />}
                </div>
                <div style={{ paddingBottom: 20, flex: 1 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                    <span style={{ fontSize: 16 }}>{s.icon}</span>
                    <span style={{ fontWeight: 600, fontSize: 14 }}>{s.title}</span>
                  </div>
                  <div style={{ fontSize: 13, color: "var(--text2)", lineHeight: 1.7 }}>{s.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </Section>

        {/* Tech Stack */}
        <Section title="System Architecture & Tools Used">
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            {[
              { layer: "Frontend", tech: "Next.js 14 (App Router)", detail: "React dashboard, real-time polling, upload UI. Deployed on Vercel free tier.", color: "var(--accent2)" },
              { layer: "Backend API", tech: "Next.js API Routes", detail: "REST endpoints for submit, campaigns, videos, stats. Serverless, scales automatically.", color: "var(--accent2)" },
              { layer: "Video Processing", tech: "FFmpeg (system)", detail: "Audio extraction, frame capture, metadata parsing. Open-source, zero cost.", color: "var(--cyan)" },
              { layer: "Transcription", tech: "Groq Whisper Large V3", detail: "Free tier: 28hrs/day. Fastest Whisper inference available. Multi-language.", color: "var(--green)" },
              { layer: "AI Analysis", tech: "Groq LLaMA 3.1 8B", detail: "Free tier: 14,400 req/day. Structured JSON output for QC decisions.", color: "var(--green)" },
              { layer: "Visual AI", tech: "Google Gemini 1.5 Flash", detail: "Free tier: 1,500 req/day, 1M tokens. Frame-level brand/product detection.", color: "var(--green)" },
              { layer: "WhatsApp Intake", tech: "Twilio WA Business API", detail: "Webhook receives videos. Auto-reply on status change. Free sandbox available.", color: "var(--amber)" },
              { layer: "Data Store", tech: "In-memory (demo)", detail: "Production: Supabase free tier (500MB) or Neon PostgreSQL free. Zero cost.", color: "var(--text2)" },
              { layer: "Hosting", tech: "Vercel", detail: "Free tier: 100GB bandwidth, serverless functions, automatic CI/CD from GitHub.", color: "var(--text2)" },
              { layer: "File Storage", tech: "Temp OS filesystem", detail: "Production: Cloudflare R2 free tier (10GB/mo) or Supabase Storage.", color: "var(--text2)" },
            ].map((t, i) => (
              <div key={i} style={{ padding: "12px 14px", background: "var(--bg3)", borderRadius: 8, borderLeft: `3px solid ${t.color}` }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                  <span style={{ fontSize: 11, color: "var(--text3)", textTransform: "uppercase", letterSpacing: "0.06em" }}>{t.layer}</span>
                </div>
                <div style={{ fontWeight: 600, fontSize: 13, color: t.color, marginBottom: 3 }}>{t.tech}</div>
                <div style={{ fontSize: 12, color: "var(--text2)", lineHeight: 1.6 }}>{t.detail}</div>
              </div>
            ))}
          </div>
        </Section>

        {/* QC Scoring */}
        <Section title="QC Logic & Scoring Methodology">
          <div style={{ marginBottom: 16, padding: "14px 16px", background: "var(--bg3)", borderRadius: 10, fontSize: 13, color: "var(--text2)", lineHeight: 1.8 }}>
            <strong style={{ color: "var(--text)" }}>QC Score (0–100)</strong> is a weighted average across 5 checks:{" "}
            Brand Mention (25%), No Competitor (20%), No Profanity (20%), Format/Duration (15%), Audio Quality (10%).
            Visual checks add signal but don't affect the primary weighted score.
          </div>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ borderBottom: "1px solid var(--border)" }}>
                {["Check", "Weight", "Pass Condition", "On Fail"].map(h => (
                  <th key={h} style={{ textAlign: "left", padding: "8px 12px", fontSize: 11, color: "var(--text3)", fontWeight: 500, textTransform: "uppercase" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[
                { check: "Brand Mention", weight: "25%", pass: "Required keyword in transcript (LLaMA verified)", fail: "Flag: missing_brand_mention (HIGH)" },
                { check: "No Competitor Mention", weight: "20%", pass: "None of bannedWords found in transcript", fail: "Flag: competitor_mention (HIGH) → auto-reject" },
                { check: "No Profanity", weight: "20%", pass: "No profanity detected in transcript", fail: "Flag: profanity (HIGH) → auto-reject" },
                { check: "Correct Format", weight: "15%", pass: "Aspect ratio matches deliverable type", fail: "Flag: wrong_aspect_ratio (MEDIUM)" },
                { check: "Correct Duration", weight: "10%", pass: "Duration within campaign brief limits", fail: "Flag: wrong_duration (MEDIUM)" },
                { check: "Audio Quality", weight: "10%", pass: "Transcript extracted successfully", fail: "Flag: poor_audio (LOW)" },
                { check: "Product Visible (visual)", weight: "bonus", pass: "Gemini detects brand product in frames", fail: "Flag: missing_product (HIGH)" },
                { check: "Video Quality (visual)", weight: "bonus", pass: "Gemini rates quality as medium/high", fail: "Flag: low_quality (MEDIUM)" },
              ].map((r, i) => (
                <tr key={i} style={{ borderBottom: "1px solid var(--border)" }}>
                  <td style={{ padding: "10px 12px", fontSize: 13, fontWeight: 500 }}>{r.check}</td>
                  <td style={{ padding: "10px 12px", fontFamily: "Space Mono, monospace", fontSize: 12, color: "var(--accent2)" }}>{r.weight}</td>
                  <td style={{ padding: "10px 12px", fontSize: 12, color: "var(--green)" }}>{r.pass}</td>
                  <td style={{ padding: "10px 12px", fontSize: 12, color: "var(--red)" }}>{r.fail}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div style={{ marginTop: 16, display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
            {[
              { label: "Auto Approve", range: "Score ≥ 78", condition: "+ no high-severity flags", color: "var(--green)" },
              { label: "Human Review", range: "Score 36–77", condition: "or high flags without competitor/profanity", color: "var(--amber)" },
              { label: "Auto Reject", range: "Score ≤ 35", condition: "or any competitor/profanity flag", color: "var(--red)" },
            ].map(d => (
              <div key={d.label} style={{ padding: "12px", background: "var(--bg3)", borderRadius: 8, textAlign: "center", border: `1px solid ${d.color}30` }}>
                <div style={{ fontWeight: 700, fontSize: 14, color: d.color, marginBottom: 4 }}>{d.label}</div>
                <div style={{ fontFamily: "Space Mono, monospace", fontSize: 13, marginBottom: 4 }}>{d.range}</div>
                <div style={{ fontSize: 11, color: "var(--text3)" }}>{d.condition}</div>
              </div>
            ))}
          </div>
        </Section>

        {/* WhatsApp flow */}
        <Section title="WhatsApp Integration Flow">
          <div style={{ padding: "14px 16px", background: "var(--bg3)", borderRadius: 10, fontSize: 13, color: "var(--text2)", lineHeight: 1.8, marginBottom: 12 }}>
            Setup: Connect Twilio WA Business API sandbox → point webhook to <code style={{ background: "var(--bg2)", padding: "1px 6px", borderRadius: 4, fontSize: 11, color: "var(--accent2)" }}>/api/whatsapp</code> → creators send video to your WA number with their name + campaign name in the message.
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {[
              { from: "Creator → WA", msg: "Sends video + 'Priya | Summer Glow 2025 | Reel'", color: "var(--cyan)" },
              { from: "System → Creator", msg: "Instant reply: 'Video received! QC running... you'll hear back in 2 mins 🎬'", color: "var(--accent2)" },
              { from: "System (on approve)", msg: "'✅ Approved! Your video passed all QC checks. You're good to post! 🎉'", color: "var(--green)" },
              { from: "System (on reject)", msg: "'❌ Not approved. Issues: [1] Brand Lakme not mentioned [2] Competitor Nivea detected. Please re-record and resubmit.'", color: "var(--red)" },
              { from: "System (on review)", msg: "'👀 Your video is under human review. We'll get back to you within 2 hours.'", color: "var(--amber)" },
            ].map((item, i) => (
              <div key={i} style={{ display: "flex", gap: 12, alignItems: "flex-start", padding: "10px 12px", background: "var(--bg3)", borderRadius: 8 }}>
                <span style={{ fontSize: 11, fontWeight: 600, color: item.color, minWidth: 140, flexShrink: 0 }}>{item.from}</span>
                <span style={{ fontSize: 12, color: "var(--text2)", lineHeight: 1.6 }}>{item.msg}</span>
              </div>
            ))}
          </div>
        </Section>

        {/* Expected automation */}
        <Section title="Expected Automation Rate">
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            <div style={{ padding: "16px", background: "var(--bg3)", borderRadius: 10 }}>
              <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 12 }}>At 5,000 videos/month</div>
              {[
                { label: "Auto approved (clean videos)", value: "~2,750 (55%)", color: "var(--green)" },
                { label: "Auto rejected (critical fails)", value: "~1,000 (20%)", color: "var(--red)" },
                { label: "Human review queue", value: "~1,250 (25%)", color: "var(--amber)" },
                { label: "Human effort saved", value: "3,750 videos (75%)", color: "var(--cyan)" },
              ].map(r => (
                <div key={r.label} style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", borderBottom: "1px solid var(--border)", fontSize: 13 }}>
                  <span style={{ color: "var(--text2)" }}>{r.label}</span>
                  <span style={{ fontWeight: 600, color: r.color }}>{r.value}</span>
                </div>
              ))}
            </div>
            <div style={{ padding: "16px", background: "var(--bg3)", borderRadius: 10 }}>
              <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 12 }}>ROI Comparison</div>
              {[
                { label: "Manual review cost (5k)", value: "~₹10,41,667 ($12,500)", color: "var(--red)" },
                { label: "AI automation cost (5k)", value: "~₹3,200 ($38.50)", color: "var(--green)" },
                { label: "Monthly savings", value: "~₹10,38,000+", color: "var(--cyan)" },
                { label: "Time savings", value: "~2,500 human hours/mo", color: "var(--green)" },
                { label: "QC turnaround", value: "30-90 seconds vs 2-4 hrs", color: "var(--accent2)" },
              ].map(r => (
                <div key={r.label} style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", borderBottom: "1px solid var(--border)", fontSize: 12 }}>
                  <span style={{ color: "var(--text2)" }}>{r.label}</span>
                  <span style={{ fontWeight: 600, color: r.color }}>{r.value}</span>
                </div>
              ))}
            </div>
          </div>
        </Section>

      </main>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: 40 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20 }}>
        <div style={{ height: 3, width: 3, borderRadius: "50%", background: "var(--accent)" }} />
        <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600, color: "var(--text)" }}>{title}</h2>
        <div style={{ flex: 1, height: 1, background: "var(--border)" }} />
      </div>
      {children}
    </div>
  );
}
