import { NextRequest, NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import { existsSync } from "fs";
import path from "path";
import os from "os";
import { v4 as uuidv4 } from "uuid";
import { db } from "@/lib/store";
import { VideoSubmission } from "@/lib/types";
import { runQCPipeline } from "@/lib/qc-engine";
import { processVideo, cleanupTemp } from "@/lib/video-processor";

export const maxDuration = 60; // seconds

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();

    const creatorName = formData.get("creatorName") as string;
    const creatorPhone = formData.get("creatorPhone") as string;
    const campaignId = formData.get("campaignId") as string;
    const deliverableType = formData.get("deliverableType") as string;
    const videoFile = formData.get("video") as File | null;

    if (!creatorName || !campaignId || !deliverableType) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const campaign = db.getCampaign(campaignId);
    if (!campaign) {
      return NextResponse.json({ error: "Campaign not found" }, { status: 404 });
    }

    const id = uuidv4();
    const fileName = videoFile?.name || "demo_video.mp4";
    const fileSize = videoFile?.size || 0;

    // Create submission in pending state
    const submission: VideoSubmission = {
      id,
      creatorName,
      creatorPhone: creatorPhone || "",
      campaignId,
      campaignName: campaign.name,
      deliverableType: deliverableType as any,
      fileName,
      fileSize,
      submittedAt: new Date().toISOString(),
      status: "processing",
      qcScore: null,
      goodnessScore: null,
      qcResult: null,
      feedbackSent: false,
    };
    db.createSubmission(submission);

    // Process video asynchronously
    processSubmission(id, videoFile, campaign, deliverableType).catch(console.error);

    return NextResponse.json({ success: true, submissionId: id, status: "processing" });
  } catch (err: any) {
    console.error("Submit error:", err);
    return NextResponse.json({ error: err.message || "Internal error" }, { status: 500 });
  }
}

async function processSubmission(
  submissionId: string,
  videoFile: File | null,
  campaign: any,
  deliverableType: string
) {
  const start = Date.now();
  let tempDir: string | null = null;
  let videoPath: string | null = null;

  try {
    if (videoFile && videoFile.size > 0) {
      // Save video to temp
      const uploadDir = path.join(os.tmpdir(), "qc-uploads");
      if (!existsSync(uploadDir)) await mkdir(uploadDir, { recursive: true });
      videoPath = path.join(uploadDir, `${submissionId}_${videoFile.name}`);
      const bytes = await videoFile.arrayBuffer();
      await writeFile(videoPath, Buffer.from(bytes));

      // Extract audio + frames
      const videoInfo = await processVideo(videoPath);
      tempDir = videoInfo.tempDir;

      // Run full AI QC pipeline
      const qcResult = await runQCPipeline(
        videoInfo.audioPath,
        videoInfo.framePaths,
        deliverableType,
        videoInfo.durationSec || undefined,
        videoInfo.aspectRatio !== "unknown" ? videoInfo.aspectRatio : undefined,
        campaign
      );

      const processingTimeMs = Date.now() - start;

      db.updateSubmission(submissionId, {
        status: qcResult.decision === "approved" ? "approved"
          : qcResult.decision === "rejected" ? "rejected"
          : "review",
        qcScore: qcResult.qcScore,
        goodnessScore: qcResult.goodnessScore,
        qcResult,
        processingTimeMs,
        feedbackSent: false,
      });
    } else {
      // Demo mode: no actual video, run with empty transcript
      const qcResult = await runQCPipeline(
        null, [], deliverableType, undefined, undefined, campaign
      );
      const processingTimeMs = Date.now() - start;

      db.updateSubmission(submissionId, {
        status: qcResult.decision === "approved" ? "approved"
          : qcResult.decision === "rejected" ? "rejected"
          : "review",
        qcScore: qcResult.qcScore,
        goodnessScore: qcResult.goodnessScore,
        qcResult,
        processingTimeMs,
        feedbackSent: false,
      });
    }
  } catch (err: any) {
    console.error("Processing error for", submissionId, err);
    db.updateSubmission(submissionId, {
      status: "review",
      qcScore: 50,
      goodnessScore: 50,
      qcResult: {
        transcript: "",
        flags: [{ type: "low_quality", severity: "medium", description: "Processing error: " + err.message }],
        checks: [],
        qcScore: 50,
        goodnessScore: 50,
        decision: "review",
        decisionReason: "Processing error — requires manual review",
        aiSummary: "Could not process video automatically",
      },
      processingTimeMs: Date.now() - start,
    });
  } finally {
    if (tempDir) cleanupTemp(tempDir);
    if (videoPath && existsSync(videoPath)) {
      try { require("fs").unlinkSync(videoPath); } catch {}
    }
  }
}
