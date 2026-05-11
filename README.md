# Parivestra QC — Creator Video QC Automation

> AI-powered automation system that reduces manual creator video QC from **5,000 videos reviewed by humans** to **~1,250 human reviews** (75–80% automation rate), at **~$0.008/video** vs **$2.50/video** manually.

---

## 🎯 Assignment Brief Summary

| Requirement | Status |
|---|---|
| Receive videos via WhatsApp / upload link | ✅ Twilio WA webhook + web upload |
| Map to creator, campaign, deliverable | ✅ Form + WA message parsing |
| Check against campaign brief | ✅ LLaMA AI analysis vs brief |
| Analyse audio, transcript, visuals, brand | ✅ Groq Whisper + Gemini Flash |
| Flag issues (claims, profanity, competitors, ratio) | ✅ 8 flag types with severity |
| QC score + goodness score | ✅ Weighted 0–100 scores |
| Auto-approve / reject / human review | ✅ Threshold-based routing |
| Automated creator feedback | ✅ WhatsApp reply on decision |
| Cost & campaign reporting | ✅ Reports page + cost table |

---

## 🏗️ System Architecture

```
Creator (WhatsApp)
       │
       ▼
Twilio WA API ──► /api/whatsapp (webhook)
                         │
Web Upload Form ─────────┤
                         ▼
              [Video Intake & Mapping]
              - Creator → Campaign → Deliverable
                         │
                         ▼
              [FFmpeg Processing]
              - Extract audio (MP3)
              - Extract 3 frames (JPG)
              - Get duration, resolution, aspect ratio
                         │
            ┌────────────┼────────────┐
            ▼            ▼            ▼
    [Groq Whisper]  [Gemini Flash]  [Format Check]
    Transcription   Visual Analysis  Duration/Ratio
    Language detect Brand/product    Local rules
            │            │            │
            └────────────┼────────────┘
                         ▼
              [Groq LLaMA 3.1 8B]
              Transcript Analysis:
              - Brand mention detection
              - Competitor detection
              - Profanity filter
              - Wrong claims
              - Hashtag check
                         │
                         ▼
              [Score Computation]
              QC Score (weighted 0–100)
              Goodness Score (% passed)
                         │
                         ▼
              [Auto Decision Engine]
              ≥78 → Auto Approve
              ≤35 or critical flag → Auto Reject
              35–77 → Human Review Queue
                         │
                         ▼
              [Creator Feedback]
              WhatsApp reply with:
              - Result (approve/reject/review)
              - Specific issues found
              - Fix instructions (if rejected)
```

---

## 💰 Cost Estimate — 5,000 Videos

| Component | Service | Cost/Video | 5,000 Videos |
|---|---|---|---|
| Audio transcription | Groq Whisper (free tier) | $0.000 | $0 |
| AI transcript analysis | Groq LLaMA 3.1 8B (free tier) | $0.000 | $0 |
| Visual frame analysis | Gemini 1.5 Flash (free tier) | ~$0.001 | ~$3.50 |
| Video processing | FFmpeg (self-hosted) | $0.000 | $0 |
| Hosting | Vercel (free tier) | $0.000 | $0 |
| WhatsApp intake | Twilio sandbox | ~$0.005 | ~$25 |
| Creator feedback | Twilio/WhatsApp | ~$0.002 | ~$10 |
| **TOTAL** | | **~$0.008** | **~$38.50** |

**vs Manual QC: ~$2.50/video × 5,000 = $12,500**
**Savings: $12,461.50 (99.7% cost reduction)**

---

## 📊 QC Scoring Methodology

### Weighted QC Score (0–100)
| Check | Weight | Logic |
|---|---|---|
| Brand Mention | 25% | LLaMA checks transcript for required mention keywords |
| No Competitor Mention | 20% | LLaMA + keyword check for bannedWords list |
| No Profanity | 20% | LLaMA profanity detection |
| Correct Format (ratio) | 15% | FFmpeg metadata vs deliverable type requirement |
| Correct Duration | 10% | FFmpeg duration vs campaign min/max |
| Audio Quality | 10% | Transcript extraction success |

### Auto-Decision Thresholds
- **Auto Approve**: Score ≥ 78 AND no high-severity flags
- **Human Review**: Score 36–77 OR high flags (non-critical)
- **Auto Reject**: Score ≤ 35 OR any competitor/profanity flag (immediately disqualifying)

### Flag Types
| Flag | Severity | Triggers |
|---|---|---|
| `missing_brand_mention` | HIGH | Brand not spoken in video |
| `competitor_mention` | HIGH | Competitor brand detected → auto-reject |
| `profanity` | HIGH | Profanity in transcript → auto-reject |
| `wrong_aspect_ratio` | MEDIUM | Wrong ratio for deliverable type |
| `wrong_duration` | MEDIUM | Outside campaign brief duration range |
| `missing_product` | HIGH | Product not visible in frames |
| `low_quality` | MEDIUM | Poor video/lighting quality |
| `poor_audio` | LOW | Transcript extraction failed |

---

## 🤖 Expected Automation Rate

At 5,000 videos/month:
- **~2,750 auto approved** (55%) — zero human involvement
- **~1,000 auto rejected** (20%) — zero human involvement
- **~1,250 human review** (25%) — down from 5,000 (75% reduction)

**Total human effort saved: 75–80%**
**QC turnaround: 30–90 seconds vs 2–4 hours manually**

---

## 🚀 Quick Start (Local Development)

### 1. Clone & Install
```bash
git clone https://github.com/YOUR_USERNAME/parivestra-qc
cd parivestra-qc
npm install
```

### 2. Get Free API Keys

**Groq (free — transcription + LLM analysis)**
1. Go to https://console.groq.com
2. Sign up → API Keys → Create key
3. Free tier: 28 hrs Whisper/day + 14,400 LLaMA requests/day

**Google Gemini (free — visual analysis)**
1. Go to https://aistudio.google.com
2. Get API Key → Create API key
3. Free tier: 1,500 requests/day with Gemini 1.5 Flash

### 3. Configure Environment
```bash
cp .env.example .env.local
# Edit .env.local with your keys:
# GROQ_API_KEY=gsk_...
# GEMINI_API_KEY=AI...
```

### 4. Run
```bash
npm run dev
# Open http://localhost:3000
```

---

## 🌐 Deploy to Vercel (Free)

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel

# Add env vars in Vercel dashboard:
# Settings → Environment Variables → Add:
# GROQ_API_KEY = your_key
# GEMINI_API_KEY = your_key
```

Or connect GitHub repo at https://vercel.com/new — auto-deploys on every push.

---

## 📱 WhatsApp Integration (Twilio)

1. Sign up at https://www.twilio.com (free trial credits)
2. WhatsApp Sandbox → Messaging → Sandbox settings
3. Set webhook URL: `https://your-domain.vercel.app/api/whatsapp`
4. Creators join sandbox by sending code to Twilio WA number
5. They send: `[Name] | [Campaign] | [reel/short/youtube]` + video

---

## 🔑 API Keys Needed (All Free Tier)

| Service | Where to Get | Cost |
|---|---|---|
| `GROQ_API_KEY` | https://console.groq.com | FREE |
| `GEMINI_API_KEY` | https://aistudio.google.com | FREE |
| Twilio (optional) | https://twilio.com | FREE trial |

---

## 📁 Project Structure

```
parivestra-qc/
├── app/
│   ├── page.tsx              # Dashboard
│   ├── upload/page.tsx       # Submit video
│   ├── videos/page.tsx       # All submissions
│   ├── review/page.tsx       # Human review queue
│   ├── campaigns/page.tsx    # Campaign management
│   ├── reports/page.tsx      # Cost & analytics
│   ├── architecture/page.tsx # System design doc
│   └── api/
│       ├── submit/route.ts   # Main QC pipeline trigger
│       ├── videos/route.ts   # List submissions
│       ├── videos/[id]/      # Individual submission
│       ├── campaigns/route.ts# Campaign CRUD
│       ├── stats/route.ts    # Analytics
│       └── whatsapp/route.ts # Twilio webhook
├── lib/
│   ├── qc-engine.ts         # Core AI QC pipeline
│   ├── video-processor.ts   # FFmpeg video processing
│   ├── store.ts             # In-memory DB (replace with Supabase)
│   └── types.ts             # TypeScript types
├── components/
│   └── Sidebar.tsx          # Navigation
├── .env.example             # Environment template
├── .gitignore               # Keeps .env safe
└── README.md
```

---

## ⚠️ Key Risks & Mitigations

| Risk | Mitigation |
|---|---|
| API rate limits | Fallback to local keyword analysis |
| Non-English videos | Whisper auto-detects 99 languages |
| Silent videos | Skips transcription, visual analysis still runs |
| Corrupt video files | Try/catch around FFmpeg, sends to review |
| AI false positives | Conservative thresholds + wide review zone |
| Large files (>64MB) | WhatsApp already limits to 64MB |
| Creator gaming system | Visual AI checks actual product presence |

---

## 🛠️ Production Upgrades (Beyond Free Tier)

- Replace in-memory store → **Supabase free tier** (PostgreSQL)
- Replace temp storage → **Cloudflare R2 free tier** (10GB/mo)
- Add job queue → **Upstash Redis free tier**
- Scale WhatsApp → **WA Business API official** (Meta)
- Add auth → **NextAuth.js** with Google provider

---

*Built for the Creator Video QC Automation assignment.*
