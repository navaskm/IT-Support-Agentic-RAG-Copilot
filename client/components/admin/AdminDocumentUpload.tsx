
"use client";

import { useState } from "react";
import { Upload, FileText, X, LockKeyhole } from "lucide-react";

export default function AdminDocumentUpload() {
  const [open, setOpen] = useState(false);
  const [apiKey, setApiKey] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const handleUpload = async () => {
    if (!apiKey || !file) {
      setMessage("Enter your admin key and select a file.");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch(
        "http://127.0.0.1:8080/api/ingest",
        {
          method: "POST",
          headers: {
            "X-Admin-API-Key": apiKey,
          },
          body: formData,
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Upload failed");
      }

      setMessage(
        `Success! ${data.filename} added. ${data.chunks} chunks stored.`
      );

      setApiKey("");
      setFile(null);

    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Admin upload button */}
      <button
        onClick={() => {
          setMessage("");
          setOpen(true);
        }}
        className="flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700"
      >
        <Upload size={17} />
        Add Company Document
      </button>

      {/* Upload modal */}
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">

            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">
                Add Company Document
              </h2>

              <button
                onClick={() => setOpen(false)}
                disabled={loading}
                className="text-gray-500 hover:text-gray-900"
              >
                <X size={20} />
              </button>
            </div>

            <p className="mb-5 text-sm text-gray-500">
              Verify your admin access before adding
              documents to the company knowledge base.
            </p>

            {/* Admin API Key */}
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Admin API Key
            </label>

            <div className="mb-4 flex items-center gap-2 rounded-lg border border-gray-300 px-3">
              <LockKeyhole size={18} className="text-gray-400" />

              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="Enter admin API key"
                className="w-full py-3 text-sm outline-none"
              />
            </div>

            {/* File selection */}
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Company Document
            </label>

            <label className="mb-4 flex cursor-pointer flex-col items-center rounded-lg border-2 border-dashed border-gray-300 p-6 hover:border-teal-500">
              <FileText size={30} className="mb-2 text-gray-400" />

              <span className="text-sm text-gray-700">
                {file ? file.name : "Choose a document"}
              </span>

              <span className="mt-1 text-xs text-gray-400">
                PDF, DOCX, TXT or MD (Max 10 MB)
              </span>

              <input
                type="file"
                accept=".pdf,.docx,.txt,.md"
                className="hidden"
                onChange={(e) =>
                  setFile(e.target.files?.[0] ?? null)
                }
              />
            </label>

            {/* Response message */}
            {message && (
              <p className="mb-4 rounded-lg bg-gray-100 p-3 text-sm text-gray-700">
                {message}
              </p>
            )}

            {/* Submit */}
            <button
              onClick={handleUpload}
              disabled={loading || !file || !apiKey}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-teal-600 py-3 text-sm font-medium text-white hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Upload size={17} />
              {loading ? "Uploading..." : "Upload Document"}
            </button>

          </div>
        </div>
      )}
    </>
  );
}
