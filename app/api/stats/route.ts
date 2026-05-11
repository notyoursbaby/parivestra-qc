import { NextResponse } from "next/server";
import { db } from "@/lib/store";

export async function GET() {
  return NextResponse.json({
    overall: db.getStats(),
    byCampaign: db.getCampaignStats(),
  });
}
