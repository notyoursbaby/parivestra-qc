export type DeliverableType = "reel" | "short" | "youtube" | "story" | "post";
export type QCStatus = "pending" | "processing" | "approved" | "rejected" | "review";

export interface Campaign {
  id: string;
  name: string;
  brand: string;
  brief: string;
  requiredMentions: string[];       // words/phrases that MUST appear
  bannedWords: string[];            // profanity / competitor mentions
  requiredHashtags: string[];
  deliverableTypes: DeliverableType[];
  aspectRatios: Record<DeliverableType, string>; // e.g. { reel: "9:16" }
  minDurationSec: number;
  maxDurationSec: number;
  createdAt: string;
}

export interface VideoSubmission {
  id: string;
  creatorName: string;
  creatorPhone: string;
  campaignId: string;
  campaignName: string;
  deliverableType: DeliverableType;
  fileName: string;
  fileSize: number;
  submittedAt: string;
  status: QCStatus;
  qcScore: number | null;       // 0-100
  goodnessScore: number | null; // 0-100
  qcResult: QCResult | null;
  feedbackSent: boolean;
  processingTimeMs?: number;
}

export interface QCResult {
  transcript: string;
  flags: QCFlag[];
  checks: QCCheckResult[];
  qcScore: number;
  goodnessScore: number;
  decision: "approved" | "rejected" | "review";
  decisionReason: string;
  aiSummary: string;
  detectedLanguage?: string;
  durationSec?: number;
  aspectRatio?: string;
  resolution?: string;
}

export interface QCFlag {
  type: FlagType;
  severity: "low" | "medium" | "high";
  description: string;
  timestamp?: number;
}

export type FlagType =
  | "wrong_claim"
  | "missing_brand_mention"
  | "competitor_mention"
  | "profanity"
  | "wrong_aspect_ratio"
  | "poor_audio"
  | "missing_hashtag"
  | "wrong_duration"
  | "low_quality"
  | "missing_product";

export interface QCCheckResult {
  checkName: string;
  passed: boolean;
  score: number; // 0-100
  weight: number; // importance weight
  detail: string;
}

export interface DashboardStats {
  total: number;
  approved: number;
  rejected: number;
  review: number;
  pending: number;
  processing: number;
  avgQcScore: number;
  avgGoodnessScore: number;
  automationRate: number; // % handled without human
  estimatedCostUsd: number;
  costPerVideo: number;
}

export interface CampaignStats {
  campaignId: string;
  campaignName: string;
  total: number;
  approved: number;
  rejected: number;
  review: number;
  avgScore: number;
}
