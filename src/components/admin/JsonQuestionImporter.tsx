// src/components/admin/JsonQuestionImporter.tsx
"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  UploadCloud,
  Download,
  CheckCircle2,
  AlertCircle,
  FileJson,
  Plus,
  Trash2,
  Edit3,
  Save,
  X,
} from "lucide-react";
import { useCbt } from "@/context/CbtProvider";
import {
  getOfficialJsonTemplate,
  validateQuestionImportJson,
  ValidationIssue,
} from "@/lib/json-validator";
import {
  CategoryCode,
  ExamPackage,
  ImportJsonSchema,
  OptionKey,
  Question,
  ScoringType,
} from "@/types/cbt";

export function JsonQuestionImporter() {
  const {
    packages,
    questions,
    importPackageQuestions,
    saveQuestion,
    removeQuestion,
  } = useCbt();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedPackageId, setSelectedPackageId] = useState<string>(
    packages[0]?.id ?? ""
  );
  const [createAsNewPackage, setCreateAsNewPackage] = useState(true);
  const [isDragging, setIsDragging] = useState(false);

  const [parsedPreview, setParsedPreview] = useState<ImportJsonSchema | null>(
    null
  );
  const [validationErrors, setValidationErrors] = useState<ValidationIssue[]>(
    []
  );
  const [importSuccess, setImportSuccess] = useState<string | null>(null);

  // Manual Quick Edit Modal State
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);

  const activePackageId = selectedPackageId || packages[0]?.id || "";
  const activeQuestions = useMemo(
    () =>
      questions
        .filter((q) => q.packageId === activePackageId)
        .sort((a, b) => a.number - b.number),
    [questions, activePackageId]
  );

  const handleDownloadTemplate = () => {
    const template = getOfficialJsonTemplate();
    const blob = new Blob([JSON.stringify(template, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "template-soal-cpns-sigma-academy.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const processJsonText = (rawText: string) => {
    setImportSuccess(null);
    setParsedPreview(null);
    setValidationErrors([]);

    try {
      const parsed = JSON.parse(rawText);
      const res = validateQuestionImportJson(parsed);
      if (!res.valid || !res.data) {
        setValidationErrors(res.errors);
        return;
      }
      setParsedPreview(res.data);
    } catch (err) {
      setValidationErrors([
        {
          path: "JSON Syntax",
          message: `Gagal membaca file JSON: ${
            err instanceof Error ? err.message : "Format sintaks tidak valid"
          }`,
        },
      ]);
    }
  };

  const handleFileChange = (file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      processJsonText(String(reader.result ?? ""));
    };
    reader.readAsText(file);
  };

  const handleConfirmImport = async () => {
    if (!parsedPreview) return;
    const now = new Date().toISOString();
    const makeUuid = () =>
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
            const r = (Math.random() * 16) | 0;
            return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
          });
    const targetPkg: ExamPackage =
      createAsNewPackage || !activePackageId
        ? {
            id: makeUuid(),
            title: parsedPreview.package_meta.title,
            description: `Diimpor melalui JSON Bank Soal (${parsedPreview.questions.length} soal).`,
            durationMinutes: parsedPreview.package_meta.duration_minutes,
            passingGrades: parsedPreview.package_meta.passing_grades,
            shuffleQuestions: false,
            shuffleOptions: false,
            status: "PUBLISHED",
            accessToken: null,
            isFree: true,
            createdAt: now,
            updatedAt: now,
          }
        : {
            ...(packages.find((p) => p.id === activePackageId) as ExamPackage),
            durationMinutes: parsedPreview.package_meta.duration_minutes,
            passingGrades: parsedPreview.package_meta.passing_grades,
            updatedAt: now,
          };

    const mappedQuestions: Question[] = parsedPreview.questions.map((q) => ({
      id: makeUuid(),
      packageId: targetPkg.id,
      number: q.number,
      category: q.category,
      topic: q.topic,
      scoringType: q.scoring_type,
      questionText: q.question_text,
      imageUrl: q.image_url ?? null,
      options: q.options,
      explanation: q.explanation,
    }));

    try {
      await importPackageQuestions(targetPkg, mappedQuestions);
      setSelectedPackageId(targetPkg.id);
      setImportSuccess(
        `Berhasil menyimpan ${mappedQuestions.length} soal ke paket "${targetPkg.title}".`
      );
      setParsedPreview(null);
    } catch (err) {
      setValidationErrors([
        {
          path: "Database",
          message:
            err instanceof Error
              ? err.message
              : "Gagal menyimpan soal ke database. Periksa koneksi dan hak akses Admin.",
        },
      ]);
    }
  };

  const openNewQuestionModal = () => {
    if (!activePackageId) return;
    const nextNum =
      activeQuestions.length > 0
        ? Math.max(...activeQuestions.map((q) => q.number)) + 1
        : 1;
    setEditingQuestion({
      id: typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `q-manual-${Date.now()}`,
      packageId: activePackageId,
      number: nextNum,
      category: "TWK",
      topic: "Pilar Negara",
      scoringType: "binary",
      questionText: "",
      imageUrl: null,
      options: [
        { key: "A", text: "", score: 5 },
        { key: "B", text: "", score: 0 },
        { key: "C", text: "", score: 0 },
        { key: "D", text: "", score: 0 },
        { key: "E", text: "", score: 0 },
      ],
      explanation: "",
    });
  };

  const handleSaveManualQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingQuestion) return;
    await saveQuestion(editingQuestion);
    setEditingQuestion(null);
  };

  return (
    <div className="space-y-6">
      {/* Bagian 1: Upload JSON Drag-and-Drop + Download Template */}
      <div className="glass-panel rounded-3xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <FileJson className="h-5 w-5 text-[#0B4FA3]" />
              Import Bank Soal JSON Tervalidasi
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Mendukung skema resmi TWK/TIU (`binary`: +5/0) dan TKP (`weighted`: bobot 1–5).
            </p>
          </div>
          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/80 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-bold text-[#0B4FA3] dark:text-sky-300 hover:bg-white transition"
          >
            <Download className="h-4 w-4" />
            Download Template JSON
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs">
          <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
            <input
              type="radio"
              checked={createAsNewPackage}
              onChange={() => setCreateAsNewPackage(true)}
            />
            Buat sebagai Paket Try Out Baru (dari `package_meta`)
          </label>
          <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
            <input
              type="radio"
              checked={!createAsNewPackage}
              onChange={() => setCreateAsNewPackage(false)}
            />
            Timpa soal pada paket terpilih di bawah
          </label>
        </div>

        {/* Dropzone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            handleFileChange(e.dataTransfer.files?.[0]);
          }}
          onClick={() => fileInputRef.current?.click()}
          className={`cursor-pointer rounded-2xl border-2 border-dashed p-8 text-center transition ${
            isDragging
              ? "border-[#0B4FA3] bg-sky-500/10"
              : "border-slate-300 dark:border-slate-700 bg-white/45 dark:bg-slate-900/40 hover:border-[#0B4FA3]"
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => handleFileChange(e.target.files?.[0])}
          />
          <UploadCloud className="h-10 w-10 text-[#0B4FA3] mx-auto mb-2.5" />
          <p className="text-sm font-bold text-slate-900 dark:text-white">
            Seret & lepaskan file JSON di sini, atau klik untuk memilih file
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Validasi skema otomatis akan memeriksa setiap nomor soal, kunci jawaban, dan bobot poin.
          </p>
        </div>

        {/* Pesan Sukses */}
        {importSuccess && (
          <div className="rounded-2xl bg-emerald-500/15 border border-emerald-500/40 p-4 flex items-center gap-2.5 text-xs sm:text-sm font-bold text-emerald-800 dark:text-emerald-200">
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            {importSuccess}
          </div>
        )}

        {/* Daftar Error Validasi Per Baris/Indeks */}
        {validationErrors.length > 0 && (
          <div className="rounded-2xl bg-rose-500/10 border border-rose-400/40 p-4 space-y-2">
            <p className="text-xs font-extrabold text-rose-700 dark:text-rose-300 flex items-center gap-1.5">
              <AlertCircle className="h-4 w-4" />
              Ditemukan {validationErrors.length} Kesalahan Skema JSON:
            </p>
            <ul className="list-disc pl-5 text-xs text-rose-700 dark:text-rose-200 space-y-1 max-h-48 overflow-y-auto">
              {validationErrors.map((err, i) => (
                <li key={i}>
                  <code className="font-mono font-bold">{err.path}</code> —{" "}
                  {err.message}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Pratinjau Soal Sebelum Disimpan */}
        {parsedPreview && (
          <div className="rounded-2xl bg-sky-500/10 border border-sky-400/40 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-extrabold uppercase text-[#0B4FA3] dark:text-sky-300">
                  Validasi Lulus • Pratinjau Impor
                </p>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  {parsedPreview.package_meta.title}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {parsedPreview.questions.length} Soal • Durasi{" "}
                  {parsedPreview.package_meta.duration_minutes} menit • PG TWK{" "}
                  {parsedPreview.package_meta.passing_grades.TWK} / TIU{" "}
                  {parsedPreview.package_meta.passing_grades.TIU} / TKP{" "}
                  {parsedPreview.package_meta.passing_grades.TKP}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setParsedPreview(null)}
                  className="rounded-xl px-3.5 py-2 text-xs font-bold text-slate-600 hover:bg-white/60"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => void handleConfirmImport()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                >
                  <Save className="h-4 w-4" />
                  Simpan ke Database
                </button>
              </div>
            </div>

            <div className="max-h-60 overflow-y-auto space-y-2">
              {parsedPreview.questions.slice(0, 10).map((q) => (
                <div
                  key={q.number}
                  className="rounded-xl bg-white/80 dark:bg-slate-900/70 p-3 text-xs flex items-start justify-between gap-3"
                >
                  <div>
                    <span className="font-extrabold text-[#0B4FA3]">
                      #{q.number} [{q.category} • {q.topic}]
                    </span>{" "}
                    <span className="text-slate-700 dark:text-slate-200">
                      {q.question_text}
                    </span>
                  </div>
                  <span className="shrink-0 rounded-md bg-slate-200 dark:bg-slate-800 px-2 py-0.5 font-mono text-[10px]">
                    {q.scoring_type}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Bagian 2: CRUD Manual Bank Soal per Paket */}
      <div className="glass-panel rounded-3xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              Bank Soal Paket
            </h2>
            <select
              value={activePackageId}
              onChange={(e) => setSelectedPackageId(e.target.value)}
              className="rounded-xl bg-white/80 dark:bg-slate-900/70 border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-bold"
            >
              {packages.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={openNewQuestionModal}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B4FA3] px-4 py-2 text-xs font-bold text-white hover:opacity-95"
          >
            <Plus className="h-4 w-4" />
            Tambah Soal Manual
          </button>
        </div>

        <div className="space-y-2.5">
          {activeQuestions.map((q) => (
            <div
              key={q.id}
              className="rounded-2xl bg-white/65 dark:bg-slate-900/55 border border-white/50 dark:border-slate-700 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded-md bg-[#0B4FA3] text-white px-2 py-0.5 font-extrabold">
                    #{q.number}
                  </span>
                  <span className="font-bold text-slate-700 dark:text-slate-200">
                    {q.category} • {q.topic}
                  </span>
                  <span className="rounded-md bg-slate-200/80 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-mono">
                    {q.scoringType}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 line-clamp-2">
                  {q.questionText}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setEditingQuestion(structuredClone(q))}
                  className="inline-flex items-center gap-1 rounded-xl bg-sky-500/15 px-3 py-1.5 text-xs font-bold text-[#0B4FA3] dark:text-sky-300 hover:bg-sky-500/25"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm(`Hapus soal nomor ${q.number}?`)) {
                      void removeQuestion(q.id);
                    }
                  }}
                  className="inline-flex items-center gap-1 rounded-xl bg-rose-500/15 px-3 py-1.5 text-xs font-bold text-rose-700 dark:text-rose-300 hover:bg-rose-500/25"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Modal Edit / Tambah Soal Manual */}
      {editingQuestion && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="glass-panel-elevated w-full max-w-2xl rounded-3xl p-6 my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                Edit Soal #{editingQuestion.number}
              </h3>
              <button
                type="button"
                onClick={() => setEditingQuestion(null)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-200/70"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveManualQuestion} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="font-bold block mb-1">Nomor</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={editingQuestion.number}
                    onChange={(e) =>
                      setEditingQuestion({
                        ...editingQuestion,
                        number: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white/80 dark:bg-slate-900 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-bold block mb-1">Kategori</label>
                  <select
                    value={editingQuestion.category}
                    onChange={(e) => {
                      const cat = e.target.value as CategoryCode;
                      setEditingQuestion({
                        ...editingQuestion,
                        category: cat,
                        scoringType: cat === "TKP" ? "weighted" : "binary",
                      });
                    }}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white/80 dark:bg-slate-900 px-3 py-2"
                  >
                    <option value="TWK">TWK</option>
                    <option value="TIU">TIU</option>
                    <option value="TKP">TKP</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold block mb-1">Tipe Nilai</label>
                  <select
                    value={editingQuestion.scoringType}
                    onChange={(e) =>
                      setEditingQuestion({
                        ...editingQuestion,
                        scoringType: e.target.value as ScoringType,
                      })
                    }
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white/80 dark:bg-slate-900 px-3 py-2"
                  >
                    <option value="binary">binary (+5/0)</option>
                    <option value="weighted">weighted (1–5)</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold block mb-1">Sub-Materi (Topic)</label>
                  <input
                    type="text"
                    required
                    value={editingQuestion.topic}
                    onChange={(e) =>
                      setEditingQuestion({
                        ...editingQuestion,
                        topic: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white/80 dark:bg-slate-900 px-3 py-2"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold block mb-1">Teks Soal</label>
                <textarea
                  rows={3}
                  required
                  value={editingQuestion.questionText}
                  onChange={(e) =>
                    setEditingQuestion({
                      ...editingQuestion,
                      questionText: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white/80 dark:bg-slate-900 px-3 py-2"
                />
              </div>

              <div className="space-y-2">
                <label className="font-bold block">Pilihan Jawaban (A–E) & Skor</label>
                {editingQuestion.options.map((opt, idx) => (
                  <div key={opt.key} className="flex items-center gap-2">
                    <span className="w-7 text-center font-extrabold">
                      {opt.key}
                    </span>
                    <input
                      type="text"
                      required
                      value={opt.text}
                      onChange={(e) => {
                        const nextOpts = [...editingQuestion.options];
                        nextOpts[idx] = { ...opt, text: e.target.value };
                        setEditingQuestion({
                          ...editingQuestion,
                          options: nextOpts,
                        });
                      }}
                      className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white/80 dark:bg-slate-900 px-3 py-1.5"
                    />
                    <input
                      type="number"
                      min={0}
                      max={5}
                      value={opt.score}
                      onChange={(e) => {
                        const nextOpts = [...editingQuestion.options];
                        nextOpts[idx] = {
                          ...opt,
                          key: opt.key as OptionKey,
                          score: Number(e.target.value),
                        };
                        setEditingQuestion({
                          ...editingQuestion,
                          options: nextOpts,
                        });
                      }}
                      className="w-16 rounded-xl border border-slate-300 dark:border-slate-700 bg-white/80 dark:bg-slate-900 px-2 py-1.5 text-center font-bold"
                    />
                  </div>
                ))}
              </div>

              <div>
                <label className="font-bold block mb-1">Pembahasan Detail</label>
                <textarea
                  rows={3}
                  required
                  value={editingQuestion.explanation}
                  onChange={(e) =>
                    setEditingQuestion({
                      ...editingQuestion,
                      explanation: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white/80 dark:bg-slate-900 px-3 py-2"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingQuestion(null)}
                  className="rounded-xl px-4 py-2 font-bold text-slate-600"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#0B4FA3] px-5 py-2 font-bold text-white"
                >
                  Simpan Soal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
