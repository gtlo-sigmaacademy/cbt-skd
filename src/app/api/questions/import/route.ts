// src/app/api/questions/import/route.ts
import { NextResponse } from "next/server";
import { validateQuestionImportJson } from "@/lib/json-validator";

export async function POST(request: Request) {
  try {
    const raw = await request.json();
    const validation = validateQuestionImportJson(raw);

    if (!validation.valid || !validation.data) {
      return NextResponse.json(
        {
          valid: false,
          errors: validation.errors,
        },
        { status: 422 }
      );
    }

    return NextResponse.json({
      valid: true,
      summary: {
        title: validation.data.package_meta.title,
        durationMinutes: validation.data.package_meta.duration_minutes,
        totalQuestions: validation.data.questions.length,
        twkCount: validation.data.questions.filter((q) => q.category === "TWK").length,
        tiuCount: validation.data.questions.filter((q) => q.category === "TIU").length,
        tkpCount: validation.data.questions.filter((q) => q.category === "TKP").length,
      },
      data: validation.data,
    });
  } catch {
    return NextResponse.json(
      {
        valid: false,
        errors: [
          {
            path: "root",
            message: "Body permintaan bukan JSON yang valid.",
          },
        ],
      },
      { status: 400 }
    );
  }
}
