// src/app/api/packages/route.ts
import { NextResponse } from "next/server";
import { getCbtRepository } from "@/lib/db";
import { ExamPackage } from "@/types/cbt";

export async function GET() {
  const repo = getCbtRepository();
  const snap = await repo.loadAll();
  return NextResponse.json({
    mode: repo.mode,
    packages: snap.packages,
  });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as ExamPackage;
    if (!body?.title || !body?.durationMinutes) {
      return NextResponse.json(
        { error: "Judul paket dan durasi menit wajib diisi." },
        { status: 400 }
      );
    }
    const repo = getCbtRepository();
    const saved = await repo.upsertPackage({
      ...body,
      id: body.id || `pkg-${Date.now()}`,
      createdAt: body.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    return NextResponse.json({ data: saved }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Gagal memproses permintaan paket Try Out." },
      { status: 500 }
    );
  }
}
