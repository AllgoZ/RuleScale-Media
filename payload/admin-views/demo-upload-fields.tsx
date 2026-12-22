"use client";

import { Button, FieldError, FieldLabel, useField } from "@payloadcms/ui";
import { useRef, useState } from "react";

const MAX_MB = 10;

type UploadProps = {
  path: string;
  kind: "html" | "wireframe";
  label: string;
  accept: string;
  hint: string;
  required?: boolean;
};

function DemoUploadField({ path, kind, label, accept, hint, required }: UploadProps) {
  const { value, setValue, showError, errorMessage } = useField<string>({ path });
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function upload(file: File) {
    setError(null);
    if (file.size > MAX_MB * 1024 * 1024) {
      setError(`This file is over ${MAX_MB} MB.`);
      return;
    }
    setUploading(true);
    try {
      const signResponse = await fetch(`/api/demo-sites/sign?kind=${kind}`, { method: "POST" });
      const signed = await signResponse.json();
      if (!signResponse.ok) throw new Error(signed.error || "Could not start the upload.");

      const body = new FormData();
      Object.entries(signed.fields as Record<string, string>).forEach(([key, field]) =>
        body.append(key, field)
      );
      body.append("file", file);

      const response = await fetch(signed.uploadUrl, { method: "POST", body });
      const result = await response.json();
      if (!response.ok || !result.secure_url) {
        throw new Error(result.error?.message || "Upload failed.");
      }
      setValue(result.secure_url);
      setFileName(file.name);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div style={{ marginBottom: "1.5rem", position: "relative" }}>
      <FieldLabel label={label} path={path} required={required} />
      <FieldError path={path} message={errorMessage} showError={showError} />

      {value && kind === "wireframe" ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={value} alt="" style={{ display: "block", maxWidth: 240, marginBottom: 8 }} />
      ) : null}
      {value && kind === "html" ? (
        <p style={{ marginBottom: 8 }}>{fileName ? `Uploaded ${fileName}` : "HTML file uploaded."}</p>
      ) : null}

      <input
        ref={inputRef}
        type="file"
        accept={accept}
        style={{ display: "none" }}
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void upload(file);
          event.target.value = "";
        }}
      />
      <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
        <Button
          buttonStyle="secondary"
          size="small"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
        >
          {uploading ? "Uploading…" : value ? "Replace file" : "Choose file"}
        </Button>
        {value && !required ? (
          <Button buttonStyle="secondary" size="small" onClick={() => setValue("")}>
            Remove
          </Button>
        ) : null}
        <span style={{ fontSize: 13, color: "var(--theme-elevation-500)" }}>
          {hint} Up to {MAX_MB} MB. Save after the upload finishes.
        </span>
      </div>

      {error ? (
        <p style={{ color: "var(--theme-error-500)", fontSize: 13, marginTop: 8 }}>{error}</p>
      ) : null}
    </div>
  );
}

export function DemoHtmlUploadField({ path }: { path: string }) {
  return (
    <DemoUploadField
      path={path}
      kind="html"
      label="Website HTML file"
      accept=".html,.htm,text/html"
      hint="One .html file with its CSS and JavaScript inside; images as web links."
      required
    />
  );
}

export function DemoWireframeUploadField({ path }: { path: string }) {
  return (
    <DemoUploadField
      path={path}
      kind="wireframe"
      label="Wireframe image (optional)"
      accept="image/jpeg,image/png,image/webp"
      hint="JPG, PNG or WebP."
    />
  );
}
