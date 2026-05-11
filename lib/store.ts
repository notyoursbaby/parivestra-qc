import { Campaign, VideoSubmission } from "./types";

// ─── In-memory store (persists for server process lifetime) ───────────────────
// In production: replace with Supabase free tier / PlanetScale / Neon free tier

const store = {
  campaigns: new Map<string, Campaign>(),
  submissions: new Map<string, VideoSubmission>(),
};

// ─── Seed campaigns ────────────────────────────────────────────────────────────
const seedCampaigns: Campaign[] = [
  {
    id: "camp_001",
    name: "Summer Glow 2025",
    brand: "Lakme",
    brief:
      "Creators must showcase the Lakme Sun Expert SPF 50 sunscreen. Mention 'Lakme Sun Expert' at least once verbally. Show the product clearly. Use #LakmeGlow and #SunExpert. No competitor brands (Neutrogena, Ponds, Nivea). Duration 15-60 seconds. Aspect ratio 9:16 for Reels.",
    requiredMentions: ["lakme", "sun expert", "spf"],
    bannedWords: ["neutrogena", "ponds", "nivea", "loreal", "garnier", "competitor"],
    requiredHashtags: ["#LakmeGlow", "#SunExpert"],
    deliverableTypes: ["reel", "story"],
    aspectRatios: { reel: "9:16", short: "9:16", youtube: "16:9", story: "9:16", post: "1:1" },
    minDurationSec: 15,
    maxDurationSec: 60,
    createdAt: new Date().toISOString(),
  },
  {
    id: "camp_002",
    name: "Healthy Mornings",
    brand: "Mamaearth",
    brief:
      "Promote Mamaearth Vitamin C face wash. Must say 'Mamaearth' at least once. Show morning skincare routine. Include #Mamaearth and #VitaminCGlow. No mention of Plum, WOW, or mCaffeine. 30-90 seconds for YouTube Shorts.",
    requiredMentions: ["mamaearth", "vitamin c"],
    bannedWords: ["plum", "wow skin", "mcaffeine", "the ordinary", "minimalist"],
    requiredHashtags: ["#Mamaearth", "#VitaminCGlow"],
    deliverableTypes: ["short", "youtube"],
    aspectRatios: { reel: "9:16", short: "9:16", youtube: "16:9", story: "9:16", post: "1:1" },
    minDurationSec: 30,
    maxDurationSec: 90,
    createdAt: new Date().toISOString(),
  },
  {
    id: "camp_003",
    name: "Fit & Fast",
    brand: "HealthKart",
    brief:
      "Showcase HealthKart HK Vitals supplements. Must mention 'HealthKart' or 'HK Vitals'. Show workout or fitness routine. Use #HealthKart and #HKVitals. No competitor mentions (Myprotein, GNC, Optimum Nutrition). 20-60 seconds for Reels.",
    requiredMentions: ["healthkart", "hk vitals"],
    bannedWords: ["myprotein", "gnc", "optimum nutrition", "muscleblaze"],
    requiredHashtags: ["#HealthKart", "#HKVitals"],
    deliverableTypes: ["reel", "short"],
    aspectRatios: { reel: "9:16", short: "9:16", youtube: "16:9", story: "9:16", post: "1:1" },
    minDurationSec: 20,
    maxDurationSec: 60,
    createdAt: new Date().toISOString(),
  },
];

seedCampaigns.forEach((c) => store.campaigns.set(c.id, c));

export const db = {
  // Campaigns
  getCampaigns: (): Campaign[] => Array.from(store.campaigns.values()),
  getCampaign: (id: string): Campaign | undefined => store.campaigns.get(id),
  createCampaign: (c: Campaign) => { store.campaigns.set(c.id, c); return c; },

  // Submissions
  getSubmissions: (): VideoSubmission[] =>
    Array.from(store.submissions.values()).sort(
      (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
    ),
  getSubmission: (id: string): VideoSubmission | undefined => store.submissions.get(id),
  createSubmission: (s: VideoSubmission) => { store.submissions.set(s.id, s); return s; },
  updateSubmission: (id: string, updates: Partial<VideoSubmission>) => {
    const existing = store.submissions.get(id);
    if (!existing) return null;
    const updated = { ...existing, ...updates };
    store.submissions.set(id, updated);
    return updated;
  },

  // Stats
  getStats: () => {
    const subs = Array.from(store.submissions.values());
    const approved = subs.filter((s) => s.status === "approved").length;
    const rejected = subs.filter((s) => s.status === "rejected").length;
    const review = subs.filter((s) => s.status === "review").length;
    const scored = subs.filter((s) => s.qcScore !== null);
    const automated = approved + rejected; // no human needed
    const costPerVideo = 0.008; // ~$0.008 per video (Groq free + Gemini free estimate)

    return {
      total: subs.length,
      approved,
      rejected,
      review,
      pending: subs.filter((s) => s.status === "pending").length,
      processing: subs.filter((s) => s.status === "processing").length,
      avgQcScore: scored.length
        ? Math.round(scored.reduce((a, b) => a + (b.qcScore ?? 0), 0) / scored.length)
        : 0,
      avgGoodnessScore: scored.length
        ? Math.round(scored.reduce((a, b) => a + (b.goodnessScore ?? 0), 0) / scored.length)
        : 0,
      automationRate: subs.length
        ? Math.round((automated / subs.length) * 100)
        : 0,
      estimatedCostUsd: parseFloat((subs.length * costPerVideo).toFixed(2)),
      costPerVideo,
    };
  },

  getCampaignStats: () => {
    const subs = Array.from(store.submissions.values());
    const campaigns = Array.from(store.campaigns.values());
    return campaigns.map((c) => {
      const cs = subs.filter((s) => s.campaignId === c.id);
      const scored = cs.filter((s) => s.qcScore !== null);
      return {
        campaignId: c.id,
        campaignName: c.name,
        total: cs.length,
        approved: cs.filter((s) => s.status === "approved").length,
        rejected: cs.filter((s) => s.status === "rejected").length,
        review: cs.filter((s) => s.status === "review").length,
        avgScore: scored.length
          ? Math.round(scored.reduce((a, b) => a + (b.qcScore ?? 0), 0) / scored.length)
          : 0,
      };
    });
  },
};
