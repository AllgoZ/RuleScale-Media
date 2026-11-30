"use client";

import { Button, FieldError, FieldLabel, TextInput, useField } from "@payloadcms/ui";
import type { ChangeEvent } from "react";
import { useRef, useState } from "react";

const MAX_MB = 100;

type SignedUpload = {
  uploadUrl: string;
  fields: Record<string, string>;
};

/** Sends the file straight from the browser to Cloudinary: videos are too large to pass
 * through a serverless function. */
function sendToCloudinary(
  { uploadUrl, fields }: SignedUpload,
  file: File,
  onProgress: (percent: number) => void
) {
  return new Promise<string>((resolve, reject) => {
    const body = new FormData();
    Object.entries(fields).forEach(([key, value]) => body.append(key, value));
    body.append("file", file);

    const request = new XMLHttpRequest();
    request.open("POST", uploadUrl);
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100));
    };
    request.onload = () => {
      let result: { secure_url?: string; error?: { message?: string } } = {};
      try {
        result = JSON.parse(request.responseText);
      } catch {
        // Non-JSON error page: handled below.
      }
      if (request.status < 300 && result.secure_url) resolve(result.secure_url);
      else reject(new Error(result.error?.message || "Upload failed."));
    };
    request.onerror = () => reject(new Error("Upload failed. Check your connection."));
    request.send(body);
  });
}

export function ReelVideoUploadField({ path }: { path: string }) {
  const { value, setValue, showError, errorMessage } = useField<string>({ path });
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const uploading = progress !== null;

  async function handleFileSelected(file: File) {
    setError(null);
    if (file.size > MAX_MB * 1024 * 1024) {
      setError(
        `This file is over ${MAX_MB} MB. Export it as a 1080×1920 MP4 (H.264) and upload again.`
      );
      return;
    }
    setProgress(0);
    try {
      const response = await fetch("/api/reels/sign", { method: "POST" });
      const signed = await response.json();
      if (!response.ok) throw new Error(signed.error || "Could not start the upload.");
      setValue(await sendToCloudinary(signed, file, setProgress));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setProgress(null);
    }
  }

  return (
    <div style={{ marginBottom: "1.5rem" }}>
      <FieldLabel label="Video" path={path} required />

      {value ? (
        <video
          key={value}
          src={value}
          controls
          preload="metadata"
          style={{
            display: "block",
            width: 180,
            aspectRatio: "9 / 16",
            objectFit: "cover",
            borderRadius: 8,
            marginBottom: 8,
            background: "#000",
          }}
        />
      ) : null}

      <div style={{ display: "flex", gap: 12, alignItems: "center", marginBottom: 8 }}>
        <input
          ref={fileInputRef}
          type="file"
          accept="video/mp4,video/quicktime,video/webm"
          style={{ display: "none" }}
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void handleFileSelected(file);
            event.target.value = "";
          }}
        />
        <Button
          buttonStyle="secondary"
          size="small"
          disabled={uploading}
          onClick={() => fileInputRef.current?.click()}
        >
          {uploading ? `Uploading… ${progress}%` : "Upload video to Cloudinary"}
        </Button>
        <span style={{ fontSize: 13, color: "var(--theme-elevation-500)" }}>
          Vertical 9:16 MP4, up to {MAX_MB} MB. Save after the upload finishes.
        </span>
      </div>

      {error ? (
        <p style={{ color: "var(--theme-error-500)", fontSize: 13, marginBottom: 8 }}>{error}</p>
      ) : null}

      <div style={{ position: "relative" }}>
        <FieldError path={path} message={errorMessage} showError={showError} />
        <TextInput
          path={path}
          value={value || ""}
          onChange={(event: ChangeEvent<HTMLInputElement>) => setValue(event.target.value)}
          placeholder="Or paste a video URL"
        />
      </div>
    </div>
  );
}
