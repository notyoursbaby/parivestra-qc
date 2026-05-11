import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/store";
import { v4 as uuidv4 } from "uuid";

// ─── Twilio WhatsApp Webhook ───────────────────────────────────────────────────
// Set this URL in Twilio Console → Messaging → WhatsApp Sandbox → When a message comes in
// POST https://your-domain.com/api/whatsapp

export async function POST(req: NextRequest) {
  try {
    const body = await req.text();
    const params = new URLSearchParams(body);

    const from = params.get("From") || ""; // e.g. whatsapp:+919876543210
    const mediaUrl = params.get("MediaUrl0") || "";
    const mediaType = params.get("MediaContentType0") || "";
    const messageBody = params.get("Body") || "";
    const phone = from.replace("whatsapp:", "");

    // Parse message: "CreatorName | CampaignName | DeliverableType"
    const parts = messageBody.split("|").map((s) => s.trim());
    const creatorName = parts[0] || `Creator ${phone.slice(-4)}`;
    const campaignHint = parts[1]?.toLowerCase() || "";
    const deliverableType = (parts[2]?.toLowerCase() || "reel") as any;

    // Find matching campaign
    const campaigns = db.getCampaigns();
    const campaign =
      campaigns.find((c) => c.name.toLowerCase().includes(campaignHint)) ||
      campaigns[0];

    if (!campaign) {
      return twimlResponse("❌ No active campaigns found. Please contact your campaign manager.");
    }

    const isVideo = mediaType.startsWith("video/") || mediaUrl.includes("video");

    if (!isVideo && !mediaUrl) {
      return twimlResponse(
        `👋 Hi ${creatorName}! Send your video with format:\n\n` +
        `*YourName | CampaignName | reel*\n\n` +
        `Active campaigns:\n${campaigns.map((c) => `• ${c.name} (${c.brand})`).join("\n")}`
      );
    }

    const id = uuidv4();

    // Create submission
    const submission = {
      id,
      creatorName,
      creatorPhone: phone,
      campaignId: campaign.id,
      campaignName: campaign.name,
      deliverableType,
      fileName: `whatsapp_${id}.mp4`,
      fileSize: 0,
      submittedAt: new Date().toISOString(),
      status: "processing" as const,
      qcScore: null,
      goodnessScore: null,
      qcResult: null,
      feedbackSent: false,
    };
    db.createSubmission(submission);

    // In production: download video from Twilio mediaUrl, run pipeline
    // For demo: trigger QC with empty video (will use fallback analysis)
    triggerQC(id, campaign, deliverableType.toString()).catch(console.error);

    return twimlResponse(
      `✅ Got it, ${creatorName}! Your video for *${campaign.name}* is being reviewed by our AI QC system.\n\n` +
      `📋 Submission ID: ${id.slice(0, 8).toUpperCase()}\n⏱️ Results in 1-2 minutes.\n\n` +
      `We'll message you here with the result! 🎬`
    );
  } catch (err: any) {
    console.error("WhatsApp webhook error:", err);
    return twimlResponse("Sorry, something went wrong. Please try again.");
  }
}

async function triggerQC(submissionId: string, campaign: any, deliverableType: string) {
  // Simulate async processing
  await new Promise((r) => setTimeout(r, 2000));

  const { runQCPipeline } = await import("@/lib/qc-engine");
  const qcResult = await runQCPipeline(null, [], deliverableType, undefined, undefined, campaign);

  db.updateSubmission(submissionId, {
    status: qcResult.decision === "approved" ? "approved" : qcResult.decision === "rejected" ? "rejected" : "review",
    qcScore: qcResult.qcScore,
    goodnessScore: qcResult.goodnessScore,
    qcResult,
    feedbackSent: false,
  });

  // In production: send WhatsApp reply back to creator
  // await sendWhatsAppReply(phone, generateFeedbackMessage(qcResult));
}

function generateFeedbackMessage(qcResult: any, creatorName: string): string {
  if (qcResult.decision === "approved") {
    return `🎉 Great news ${creatorName}! Your video *PASSED* QC!\n\nQC Score: ${qcResult.qcScore}/100\n\nYou're cleared to post! ✅`;
  }
  if (qcResult.decision === "rejected") {
    const issues = qcResult.flags
      .map((f: any, i: number) => `${i + 1}. ${f.description}`)
      .join("\n");
    return `❌ ${creatorName}, your video didn't pass QC.\n\nIssues found:\n${issues}\n\nPlease fix and resubmit. 🙏`;
  }
  return `👀 ${creatorName}, your video is under human review. We'll get back to you within 2 hours!`;
}

function twimlResponse(message: string) {
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Message>${message}</Message>
</Response>`;
  return new NextResponse(xml, {
    headers: { "Content-Type": "text/xml" },
  });
}
