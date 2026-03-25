"use client";

import { useState, useCallback } from "react";
import { cn } from "@/lib/utils";

interface Props {
  onUploadComplete: () => void;
}

const ACCEPTED_TYPES = ".pdf,.txt,.md,.docx,.webp";

export function UploadZone({ onUploadComplete }: Props) {
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const uploadFile = useCallback(
    async (file: File) => {
      setUploading(true);
      setError(null);
      setSuccess(null);

      const formData = new FormData();
      formData.append("file", file);

      try {
        const res = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        });

        const data = await res.json();
        if (res.ok) {
          setSuccess(`"${file.name}" uploaded. Processing in background…`);
          onUploadComplete();
        } else {
          setError(data.error ?? "Upload failed");
        }
      } catch {
        setError("Network error during upload");
      } finally {
        setUploading(false);
        setTimeout(() => {
          setSuccess(null);
          setError(null);
        }, 5000);
      }
    },
    [onUploadComplete]
  );

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) uploadFile(file);
  }

  function handleFileInput(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      uploadFile(file);
      e.target.value = "";
    }
  }

  return (
    <div className="space-y-2">
      <label
        className={cn(
          "flex flex-col items-center justify-center gap-2 p-4 border-2 border-dashed rounded-xl cursor-pointer transition-all",
          dragging
            ? "border-indigo-400 bg-indigo-50"
            : "border-slate-300 hover:border-indigo-400 hover:bg-slate-50",
          uploading && "opacity-60 cursor-not-allowed"
        )}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
      >
        <input
          type="file"
          accept={ACCEPTED_TYPES}
          className="sr-only"
          onChange={handleFileInput}
          disabled={uploading}
        />
        <div className="w-8 h-8 bg-indigo-100 rounded-lg flex items-center justify-center">
          {uploading ? (
            <svg
              className="w-5 h-5 text-indigo-500 animate-spin"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
              />
            </svg>
          ) : (
            <svg
              className="w-5 h-5 text-indigo-500"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"
              />
            </svg>
          )}
        </div>
        <div className="text-center">
          <p className="text-sm font-medium text-slate-700">
            {uploading ? "Uploading…" : "Upload a document"}
          </p>
          <p className="text-xs text-slate-400 mt-0.5">
            PDF, TXT, MD, DOCX, WEBP
          </p>
        </div>
      </label>

      {error && (
        <p className="text-xs text-red-600 bg-red-50 px-3 py-2 rounded-lg">
          {error}
        </p>
      )}
      {success && (
        <p className="text-xs text-green-700 bg-green-50 px-3 py-2 rounded-lg">
          {success}
        </p>
      )}
    </div>
  );
}
