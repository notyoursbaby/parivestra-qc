import Groq from "groq-sdk";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { Campaign, QCCheckResult, QCFlag, QCResult, FlagType } from "./types";
import * as fs from "fs";

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY || "" });
const gemini = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

// ─── Decision thresholds ───────────────────────────────────────────────────────
const AUTO_APPROVE_THRESHOLD = 78;  // QC score >= this → auto approve
const AUTO_REJECT_THRESHOLD = 35;   // QC score <= this → auto reject
// Between 35-78 → human review queue

// ─── Check weights (must sum to 100) ──────────────────────────────────────────
const WEIGHTS = {
  brandMention: 25,
  noCompetitor: 20,
  noProfanity: 20,
  correctFormat: 15,
  correctDuration: 10,
  audioQuality: 10,
};

// ─── Step 1: Transcribe audio using Groq Whisper (free tier) ──────────────────
export async function transcribeAudio(audioPath: string): Promise<{ transcript: string; language: string }> {
  try {
    const audioBuffer = fs.readFileSync(audioPath);
    const audioFile = new File([audioBuffer], "audio.mp3", { type: "audio/mp3" });

    const transcription = await groq.audio.transcriptions.create({
      file: audioFile,
      model: "whisper-large-v3-turbo", // free on Groq
      response_format: "verbose_json",
    });

    return {
      transcript: (transcription as any).text || "",
      language: (transcription as any).language || "en",
    };
  } catch (err: any) {
    console.error("Transcription error:", err?.message);
    return { transcript: "", language: "unknown" };
  }
}

// ─── Step 2: Analyse transcript with LLaMA via Groq (free tier) ───────────────
export async function analyseTranscript(
  transcript: string,
  campaign: Campaign
): Promise<{ flags: QCFlag[]; checks: QCCheckResult[]; aiSummary: string }> {
  const prompt = `You are a video QC analyst for influencer marketing campaigns. Analyse this transcript against the campaign brief and return a JSON object ONLY (no markdown, no explanation).

Campaign: ${campaign.name}
Brand: ${campaign.brand}
Campaign Brief: ${campaign.brief}
Required Mentions (must appear): ${campaign.requiredMentions.join(", ")}
Banned Words/Brands: ${campaign.bannedWords.join(", ")}
Required Hashtags: ${campaign.requiredHashtags.join(", ")}

Transcript:
"""
${transcript || "(no transcript - silent or unclear audio)"}
"""

Return this exact JSON structure:
{
  "brandMentioned": true/false,
  "brandMentionCount": number,
  "competitorMentions": ["list of found competitor words"],
  "profanityFound": ["list of profanity found"],
  "hashtagsFound": ["list of required hashtags found in transcript"],
  "wrongClaims": ["any false or misleading product claims"],
  "contentSummary": "2-sentence summary of what the creator said",
  "toneAnalysis": "positive/neutral/negative",
  "flags": [
    {
      "type": "flag_type",
      "severity": "low/medium/high",
      "description": "specific issue description"
    }
  ]
}

Flag types to use: wrong_claim, missing_brand_mention, competitor_mention, profanity, missing_hashtag, poor_audio`;

  try {
    const completion = await groq.chat.completions.create({
      model: "llama-3.1-8b-instant", // free on Groq
      messages: [{ role: "user", content: prompt }],
      temperature: 0.1,
      max_tokens: 1000,
    });

    const raw = completion.choices[0]?.message?.content || "{}";
    const cleaned = raw.replace(/```json\n?|\n?```/g, "").trim();
    const analysis = JSON.parse(cleaned);

    const flags: QCFlag[] = analysis.flags || [];
    const checks: QCCheckResult[] = [];

    // Brand mention check
    const brandMentioned = analysis.brandMentioned === true;
    if (!brandMentioned && transcript.length > 10) {
      flags.push({
        type: "missing_brand_mention",
        severity: "high",
        description: `Brand '${campaign.brand}' not mentioned in the video`,
      });
    }
    checks.push({
      checkName: "Brand mention",
      passed: brandMentioned,
      score: brandMentioned ? 100 : 0,
      weight: WEIGHTS.brandMention,
      detail: brandMentioned
        ? `'${campaign.brand}' mentioned ${analysis.brandMentionCount || 1} time(s)`
        : `Missing required mention of '${campaign.brand}'`,
    });

    // Competitor check
    const hasCompetitor = (analysis.competitorMentions || []).length > 0;
    checks.push({
      checkName: "No competitor mentions",
      passed: !hasCompetitor,
      score: hasCompetitor ? 0 : 100,
      weight: WEIGHTS.noCompetitor,
      detail: hasCompetitor
        ? `Competitor mentioned: ${analysis.competitorMentions.join(", ")}`
        : "No competitor brands mentioned",
    });

    // Profanity check
    const hasProfanity = (analysis.profanityFound || []).length > 0;
    checks.push({
      checkName: "No profanity",
      passed: !hasProfanity,
      score: hasProfanity ? 0 : 100,
      weight: WEIGHTS.noProfanity,
      detail: hasProfanity
        ? `Profanity detected: ${analysis.profanityFound.join(", ")}`
        : "No profanity detected",
    });

    const aiSummary = analysis.contentSummary || "Content analysis completed.";

    return { flags, checks, aiSummary };
  } catch (err: any) {
    console.error("Transcript analysis error:", err?.message);
    // Fallback: run simple keyword checks locally
    return fallbackKeywordAnalysis(transcript, campaign);
  }
}

// ─── Step 3: Visual analysis with Gemini Flash (free tier) ────────────────────
export async function analyseVisuals(
  imagePaths: string[],
  campaign: Campaign
): Promise<{ flags: QCFlag[]; checks: QCCheckResult[]; productVisible: boolean }> {
  if (!imagePaths.length) {
    return {
      flags: [],
      checks: [
        {
          checkName: "Visual/product presence",
          passed: false,
          score: 0,
          weight: 0,
          detail: "No frames extracted for visual analysis",
        },
      ],
      productVisible: false,
    };
  }

  try {
    const model = gemini.getGenerativeModel({ model: "gemini-1.5-flash" }); // free tier

    const imageData = imagePaths.slice(0, 3).map((p) => ({
      inlineData: {
        data: fs.readFileSync(p).toString("base64"),
        mimeType: "image/jpeg" as const,
      },
    }));

    const prompt = `You are a QC analyst for influencer marketing videos. These are frames from a creator video for ${campaign.brand}'s campaign: "${campaign.name}".

Brief: ${campaign.brief}

Analyse ONLY what you can see and return JSON ONLY:
{
  "productVisible": true/false,
  "brandLogoVisible": true/false,
  "videoQuality": "high/medium/low",
  "lightingQuality": "good/poor",
  "competitorProductVisible": true/false,
  "competitorName": "name if visible, else null",
  "issues": ["list any visual issues"],
  "productDescription": "describe what product is shown if any"
}`;

    const result = await model.generateContent([prompt, ...imageData]);
    const raw = result.response.text();
    const cleaned = raw.replace(/```json\n?|\n?```/g, "").trim();
    const analysis = JSON.parse(cleaned);

    const flags: QCFlag[] = [];
    const checks: QCCheckResult[] = [];

    if (!analysis.productVisible) {
      flags.push({
        type: "missing_product",
        severity: "high",
        description: `${campaign.brand} product not clearly visible in video`,
      });
    }

    if (analysis.competitorProductVisible) {
      flags.push({
        type: "competitor_mention",
        severity: "high",
        description: `Competitor product visible: ${analysis.competitorName || "unknown"}`,
      });
    }

    const qualityScore =
      analysis.videoQuality === "high" ? 100 : analysis.videoQuality === "medium" ? 60 : 20;
    if (analysis.videoQuality === "low") {
      flags.push({
        type: "low_quality",
        severity: "medium",
        description: "Video quality is low — poor lighting or blurry footage",
      });
    }

    checks.push({
      checkName: "Product/brand visibility",
      passed: analysis.productVisible === true,
      score: analysis.productVisible ? 90 : 0,
      weight: 0,
      detail: analysis.productDescription || "Product visibility check complete",
    });

    checks.push({
      checkName: "Video quality",
      passed: qualityScore >= 60,
      score: qualityScore,
      weight: 0,
      detail: `Lighting: ${analysis.lightingQuality}, Quality: ${analysis.videoQuality}`,
    });

    return { flags, checks, productVisible: analysis.productVisible === true };
  } catch (err: any) {
    console.error("Visual analysis error:", err?.message);
    return {
      flags: [],
      checks: [
        {
          checkName: "Visual analysis",
          passed: true,
          score: 50,
          weight: 0,
          detail: "Visual analysis skipped (API unavailable)",
        },
      ],
      productVisible: true,
    };
  }
}

// ─── Step 4: Format checks (duration, aspect ratio) ──────────────────────────
export function checkFormat(
  durationSec: number | undefined,
  aspectRatio: string | undefined,
  deliverableType: string,
  campaign: Campaign
): { flags: QCFlag[]; checks: QCCheckResult[] } {
  const flags: QCFlag[] = [];
  const checks: QCCheckResult[] = [];

  // Duration check
  const dur = durationSec || 0;
  const durationOk =
    dur === 0 || (dur >= campaign.minDurationSec && dur <= campaign.maxDurationSec);
  if (!durationOk) {
    flags.push({
      type: "wrong_duration",
      severity: "medium",
      description: `Duration ${dur}s is outside allowed range ${campaign.minDurationSec}-${campaign.maxDurationSec}s`,
    });
  }
  checks.push({
    checkName: "Duration",
    passed: durationOk,
    score: durationOk ? 100 : 30,
    weight: WEIGHTS.correctDuration,
    detail: dur
      ? `${dur}s (allowed: ${campaign.minDurationSec}-${campaign.maxDurationSec}s)`
      : "Duration not available",
  });

  // Aspect ratio check
  const expectedRatio =
    campaign.aspectRatios[deliverableType as keyof typeof campaign.aspectRatios] || "9:16";
  const ratioOk = !aspectRatio || aspectRatio === expectedRatio;
  if (!ratioOk) {
    flags.push({
      type: "wrong_aspect_ratio",
      severity: "medium",
      description: `Aspect ratio ${aspectRatio} doesn't match expected ${expectedRatio} for ${deliverableType}`,
    });
  }
  checks.push({
    checkName: "Aspect ratio",
    passed: ratioOk,
    score: ratioOk ? 100 : 20,
    weight: WEIGHTS.correctFormat,
    detail: aspectRatio
      ? `Detected ${aspectRatio}, expected ${expectedRatio}`
      : `Expected ${expectedRatio}`,
  });

  return { flags, checks };
}

// ─── Step 5: Compute final scores ─────────────────────────────────────────────
export function computeScores(checks: QCCheckResult[]): { qcScore: number; goodnessScore: number } {
  const weightedChecks = checks.filter((c) => c.weight > 0);
  const totalWeight = weightedChecks.reduce((a, b) => a + b.weight, 0);

  let qcScore = 0;
  if (totalWeight > 0) {
    qcScore = Math.round(
      weightedChecks.reduce((acc, c) => acc + (c.score * c.weight) / totalWeight, 0)
    );
  } else {
    qcScore = Math.round(checks.reduce((a, b) => a + b.score, 0) / Math.max(checks.length, 1));
  }

  // Goodness score: higher if content is positive + brand visible + no flags from visual
  const allChecks = checks;
  const passedCount = allChecks.filter((c) => c.passed).length;
  const goodnessScore = Math.round((passedCount / Math.max(allChecks.length, 1)) * 100);

  return { qcScore: Math.min(100, qcScore), goodnessScore: Math.min(100, goodnessScore) };
}

// ─── Step 6: Make decision ────────────────────────────────────────────────────
export function makeDecision(
  qcScore: number,
  flags: QCFlag[]
): { decision: "approved" | "rejected" | "review"; reason: string } {
  const highFlags = flags.filter((f) => f.severity === "high");
  const hasCritical =
    flags.some((f) => f.type === "competitor_mention") ||
    flags.some((f) => f.type === "profanity");

  if (hasCritical || qcScore <= AUTO_REJECT_THRESHOLD) {
    const reason = hasCritical
      ? `Critical issue: ${flags.find((f) => f.type === "competitor_mention" || f.type === "profanity")?.description}`
      : `QC score ${qcScore} below rejection threshold (${AUTO_REJECT_THRESHOLD})`;
    return { decision: "rejected", reason };
  }

  if (qcScore >= AUTO_APPROVE_THRESHOLD && highFlags.length === 0) {
    return {
      decision: "approved",
      reason: `QC score ${qcScore} meets approval threshold. All critical checks passed.`,
    };
  }

  return {
    decision: "review",
    reason: `QC score ${qcScore} is in review zone (${AUTO_REJECT_THRESHOLD}-${AUTO_APPROVE_THRESHOLD}). ${highFlags.length} high-severity flag(s) require human review.`,
  };
}

// ─── Full pipeline orchestrator ───────────────────────────────────────────────
export async function runQCPipeline(
  audioPath: string | null,
  imagePaths: string[],
  deliverableType: string,
  durationSec: number | undefined,
  aspectRatio: string | undefined,
  campaign: Campaign
): Promise<QCResult> {
  const start = Date.now();

  // 1. Transcribe
  let transcript = "";
  let detectedLanguage = "en";
  if (audioPath && fs.existsSync(audioPath)) {
    const result = await transcribeAudio(audioPath);
    transcript = result.transcript;
    detectedLanguage = result.language;
  }

  // 2. Analyse transcript
  const { flags: transcriptFlags, checks: transcriptChecks, aiSummary } =
    await analyseTranscript(transcript, campaign);

  // 3. Visual analysis
  const {
    flags: visualFlags,
    checks: visualChecks,
  } = await analyseVisuals(imagePaths, campaign);

  // 4. Format checks
  const { flags: formatFlags, checks: formatChecks } = checkFormat(
    durationSec,
    aspectRatio,
    deliverableType,
    campaign
  );

  // 5. Combine
  const allFlags = [...transcriptFlags, ...visualFlags, ...formatFlags];
  const allChecks = [...transcriptChecks, ...visualChecks, ...formatChecks];

  // 6. Score
  const { qcScore, goodnessScore } = computeScores(allChecks);

  // 7. Decide
  const { decision, reason: decisionReason } = makeDecision(qcScore, allFlags);

  console.log(`QC pipeline completed in ${Date.now() - start}ms | Score: ${qcScore} | Decision: ${decision}`);

  return {
    transcript,
    flags: allFlags,
    checks: allChecks,
    qcScore,
    goodnessScore,
    decision,
    decisionReason,
    aiSummary,
    detectedLanguage,
    durationSec,
    aspectRatio,
  };
}

// ─── Fallback: local keyword analysis (no API needed) ────────────────────────
function fallbackKeywordAnalysis(
  transcript: string,
  campaign: Campaign
): { flags: QCFlag[]; checks: QCCheckResult[]; aiSummary: string } {
  const lower = transcript.toLowerCase();
  const flags: QCFlag[] = [];
  const checks: QCCheckResult[] = [];

  // Brand mention
  const brandMentioned = campaign.requiredMentions.some((m) => lower.includes(m.toLowerCase()));
  if (!brandMentioned && transcript.length > 5) {
    flags.push({
      type: "missing_brand_mention",
      severity: "high",
      description: `Brand '${campaign.brand}' not mentioned`,
    });
  }
  checks.push({
    checkName: "Brand mention",
    passed: brandMentioned,
    score: brandMentioned ? 100 : 0,
    weight: WEIGHTS.brandMention,
    detail: brandMentioned ? "Brand mention found" : "Brand not mentioned",
  });

  // Competitor
  const foundCompetitors = campaign.bannedWords.filter((w) => lower.includes(w.toLowerCase()));
  if (foundCompetitors.length) {
    flags.push({
      type: "competitor_mention",
      severity: "high",
      description: `Banned word detected: ${foundCompetitors.join(", ")}`,
    });
  }
  checks.push({
    checkName: "No competitor mentions",
    passed: foundCompetitors.length === 0,
    score: foundCompetitors.length === 0 ? 100 : 0,
    weight: WEIGHTS.noCompetitor,
    detail: foundCompetitors.length ? `Found: ${foundCompetitors.join(", ")}` : "None found",
  });

  // Profanity (basic)
  const profanityList = ["fuck", "shit", "bitch", "ass", "damn"];
  const foundProfanity = profanityList.filter((w) => lower.includes(w));
  if (foundProfanity.length) {
    flags.push({ type: "profanity", severity: "high", description: "Profanity detected" });
  }
  checks.push({
    checkName: "No profanity",
    passed: foundProfanity.length === 0,
    score: foundProfanity.length === 0 ? 100 : 0,
    weight: WEIGHTS.noProfanity,
    detail: foundProfanity.length ? "Profanity found" : "Clean",
  });

  return {
    flags,
    checks,
    aiSummary: `Fallback analysis complete. Transcript length: ${transcript.length} chars.`,
  };
}

export { AUTO_APPROVE_THRESHOLD, AUTO_REJECT_THRESHOLD };
