// src/app/api/health/route.ts
import { NextResponse } from "next/server";
import { getCbtRepository } from "@/lib/db";

export async function GET() {
  const repo = getCbtRepository();
  return NextResponse.json({
    status: "ok",
    mode: repo.mode,
    platform: "Gorontalo Sigma Academy CBT",
    timestamp: new Date().toISOString(),
  });
}
