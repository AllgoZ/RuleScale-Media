"use client";

import { Button, FieldError, FieldLabel, useField } from "@payloadcms/ui";
import { useRef, useState } from "react";

const MAX_IMAGE_MB = 10;
const MAX_FILE_MB = 500;

async function sign(body: Record<string, string>) {
  const response = await fetch("/api/shop/upload/sign", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const signed = await response.json();
  if (!response.ok) throw new Error(signed.error || "Could not start the upload.");
  return signed;
}

function useUpload(maxMb: number, run: (file: File) => Promise<void>) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function upload(file: File) {
    setError(null);
    if (file.size > maxMb * 1024 * 1024) {
      setError(`This file is over ${maxMb} MB.`);
      return;
    }
    setUploading(true);
    try {
      await run(file);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  return { upload, uploading, error };
}

function Picker({
  accept,
  uploading,
  hasValue,
  onFile,
}: {
  accept?: string;
  uploading: boolean;
  hasValue: boolean;
  onFile: (file: File) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        style={{ display: "none" }}
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) onFile(file);
          event.target.value = "";
        }}
      />
      <Button buttonStyle="secondary" size="small" disabled={uploading} onClick={() => inputRef.current?.click()}>
        {uploading ? "Uploading…" : hasValue ? "Replace file" : "Choose file"}
      </Button>
    </>
  );
}

const errorStyle = { color: "var(--theme-error-500)", fontSize: 13, marginTop: 8 };

export function ShopImageUploadField({ path }: { path: string }) {
  const { value, setValue, showError, errorMessage } = useField<string>({ path });
  const { upload, uploading, error } = useUpload(MAX_IMAGE_MB, async (file) => {
    const signed = await sign({ kind: "image" });
    const body = new FormData();
    Object.entries(signed.fields as Record<string, string>).forEach(([key, field]) => body.append(key, field));
    body.append("file", file);
    const response = await fetch(signed.uploadUrl, { method: "POST", body });
    const result = await response.json();
    if (!response.ok || !result.secure_url) throw new Error(result.error?.message || "Upload failed.");
    setValue(result.secure_url);
  });

  return (
    <div style={{ marginBottom: "1.5rem", position: "relative" }}>
      <FieldLabel label="Photo" path={path} required />
      <FieldError path={path} message={errorMessage} showError={showError} />
      {value ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={value} alt="" style={{ display: "block", maxWidth: 240, marginBottom: 8 }} />
      ) : null}
      <Picker accept="image/jpeg,image/png,image/webp" uploading={uploading} hasValue={Boolean(value)} onFile={upload} />
      {error ? <p style={errorStyle}>{error}</p> : null}
    </div>
  );
}

export function ShopFileUploadField({ path }: { path: string }) {
  const row = path.slice(0, path.lastIndexOf("."));
  const { value, setValue, showError, errorMessage } = useField<string>({ path });
  const { setValue: setFileName } = useField<string>({ path: `${row}.fileName` });
  const { setValue: setSize } = useField<number>({ path: `${row}.size` });
  const { upload, uploading, error } = useUpload(MAX_FILE_MB, async (file) => {
    const signed = await sign({ kind: "file", fileName: file.name });
    // The browser reports a missing CORS rule only as a failed request, with no status.
    const response = await fetch(signed.uploadUrl, { method: "PUT", body: file }).catch(() => {
      throw new Error(
        `The storage bucket blocked the upload. In Cloudflare, add a CORS policy on the bucket that allows PUT from ${window.location.origin}. If it has one, check your connection.`
      );
    });
    if (!response.ok) throw new Error(`Storage refused the upload (${response.status}). Check the R2 keys and bucket name.`);
    setValue(signed.key);
    setFileName(file.name);
    setSize(file.size);
  });

  return (
    <div style={{ marginBottom: "1.5rem", position: "relative" }}>
      <FieldLabel label="File" path={path} required />
      <FieldError path={path} message={errorMessage} showError={showError} />
      {value ? <p style={{ marginBottom: 8 }}>Uploaded {value.split("/").pop()}</p> : null}
      <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
        <Picker uploading={uploading} hasValue={Boolean(value)} onFile={upload} />
        <span style={{ fontSize: 13, color: "var(--theme-elevation-500)" }}>
          Up to {MAX_FILE_MB} MB. Save after the upload finishes.
        </span>
      </div>
      {error ? <p style={errorStyle}>{error}</p> : null}
    </div>
  );
}
