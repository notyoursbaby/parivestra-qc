import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/store";
import { Campaign } from "@/lib/types";
import { v4 as uuidv4 } from "uuid";

export async function GET() {
  return NextResponse.json(db.getCampaigns());
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const campaign: Campaign = {
      id: uuidv4(),
      name: body.name,
      brand: body.brand,
      brief: body.brief,
      requiredMentions: body.requiredMentions || [],
      bannedWords: body.bannedWords || [],
      requiredHashtags: body.requiredHashtags || [],
      deliverableTypes: body.deliverableTypes || ["reel"],
      aspectRatios: body.aspectRatios || { reel: "9:16", short: "9:16", youtube: "16:9", story: "9:16", post: "1:1" },
      minDurationSec: body.minDurationSec || 15,
      maxDurationSec: body.maxDurationSec || 60,
      createdAt: new Date().toISOString(),
    };
    db.createCampaign(campaign);
    return NextResponse.json(campaign);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 400 });
  }
}
