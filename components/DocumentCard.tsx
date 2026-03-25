"use client";

import { useState } from "react";
import type { Document } from "@/app/generated/prisma/client";
import { cn } from "@/lib/utils";

const FILE_TYPE_ICONS: Record<string, string> = {
  pdf: "📄",
  txt: "📝",
  md: "📋",
  docx: "📃",
  webp: "🖼️",
};

const FILE_TYPE_COLORS: Record<string, string> = {
  pdf: "bg-red-100 text-red-700",
  txt: "bg-blue-100 text-blue-700",
  md: "bg-purple-100 text-purple-700",
  docx: "bg-blue-100 text-blue-700",
  webp: "bg-green-100 text-green-700",
};

interface Props {
  document: Document;
  selected: boolean;
  onToggle: () => void;
  onDelete: () => void;
}

export function DocumentCard({ document, selected, onToggle, onDelete }: Props) {
  const [expanded, setExpanded] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const icon = FILE_TYPE_ICONS[document.fileType] ?? "📄";
  const colorClass =
    FILE_TYPE_COLORS[document.fileType] ?? "bg-slate-100 text-slate-700";
  const isProcessing = document.status === "processing";
  const isError = document.status === "error";

  async function handleDelete(e: React.MouseEvent) {
    e.stopPropagation();
    setDeleting(true);
    await onDelete();
  }

  return (
    <div
      className={cn(
        "bg-white rounded-xl border-2 transition-all duration-150 overflow-hidden",
        selected ? "border-indigo-400 shadow-md shadow-indigo-100" : "border-slate-200",
        isProcessing && "opacity-70"
      )}
    >
      <div
        className="p-3 cursor-pointer select-none"
        onClick={isProcessing ? undefined : onToggle}
      >
        <div className="flex items-start gap-2">
          {/* Checkbox */}
          <div className="flex-shrink-0 mt-0.5">
            {isProcessing ? (
              <div className="w-4 h-4 rounded border-2 border-slate-300 flex items-center justify-center">
                <div className="w-2 h-2 rounded-full bg-slate-300 animate-pulse" />
              </div>
            ) : (
              <div
                className={cn(
                  "w-4 h-4 rounded border-2 transition flex items-center justify-center",
                  selected
                    ? "bg-indigo-500 border-indigo-500"
                    : "border-slate-300 hover:border-indigo-400"
                )}
              >
                {selected && (
                  <svg
                    className="w-3 h-3 text-white"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={3}
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                )}
              </div>
            )}
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span
                className={cn(
                  "inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-xs font-medium",
                  colorClass
                )}
              >
                <span>{icon}</span>
                <span className="uppercase">{document.fileType}</span>
              </span>
              {isProcessing && (
                <span className="text-xs text-amber-600 font-medium animate-pulse">
                  Processing…
                </span>
              )}
              {isError && (
                <span className="text-xs text-red-600 font-medium">Error</span>
              )}
            </div>
            <p className="text-sm font-medium text-slate-800 truncate mt-1">
              {document.name}
            </p>
            <p className="text-xs text-slate-400 mt-0.5">
              {new Date(document.uploadedAt).toLocaleDateString()}
            </p>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-1 flex-shrink-0">
            {document.summary && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setExpanded((v) => !v);
                }}
                className="p-1 text-slate-400 hover:text-indigo-500 transition rounded"
                title="Toggle summary"
              >
                <svg
                  className={cn(
                    "w-4 h-4 transition-transform",
                    expanded && "rotate-180"
                  )}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              </button>
            )}
            <button
              onClick={handleDelete}
              disabled={deleting}
              className="p-1 text-slate-400 hover:text-red-500 transition rounded disabled:opacity-50"
              title="Delete document"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Summary accordion */}
      {expanded && document.summary && (
        <div className="px-3 pb-3 border-t border-slate-100">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mt-2 mb-1">
            Summary
          </p>
          <p className="text-xs text-slate-600 leading-relaxed line-clamp-6">
            {document.summary}
          </p>
        </div>
      )}
    </div>
  );
}
