import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/store";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const campaignId = searchParams.get("campaignId");

  let subs = db.getSubmissions();
  if (status) subs = subs.filter((s) => s.status === status);
  if (campaignId) subs = subs.filter((s) => s.campaignId === campaignId);

  return NextResponse.json(subs);
}
