// Example: File Upload to Cloudflare R2
// app/api/upload/route.ts

import { NextRequest } from "next/server";
import { getRequestContext } from "@cloudflare/next-on-pages";
import { auth } from "@/server/auth";

// POST /api/upload - Upload file to R2
export async function POST(request: NextRequest) {
  // Check authentication
  const session = await auth();
  if (!session) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Get form data
  const formData = await request.formData();
  const file = formData.get("file") as File;

  if (!file) {
    return Response.json({ error: "No file provided" }, { status: 400 });
  }

  // Validate file size (e.g., max 10MB)
  const maxSize = 10 * 1024 * 1024; // 10MB
  if (file.size > maxSize) {
    return Response.json(
      { error: "File too large. Max size is 10MB" },
      { status: 400 }
    );
  }

  // Validate file type
  const allowedTypes = ["image/jpeg", "image/png", "image/gif", "image/webp"];
  if (!allowedTypes.includes(file.type)) {
    return Response.json(
      { error: "Invalid file type. Only images are allowed" },
      { status: 400 }
    );
  }

  // Get Cloudflare environment bindings
  const { env } = getRequestContext();

  // Generate unique filename
  const timestamp = Date.now();
  const randomString = Math.random().toString(36).substring(7);
  const extension = file.name.split(".").pop();
  const filename = `${session?.user?.id || "anonymous"}/${timestamp}-${randomString}.${extension}`;

  try {
    // Upload to R2
    // @ts-ignore - BUCKET is defined in wrangler.toml and will be available at runtime
    await env.BUCKET.put(filename, file.stream(), {
      httpMetadata: {
        contentType: file.type,
      },
    });

    // Generate public URL (if bucket has public access)
    const publicUrl = `https://your-bucket.your-account.r2.cloudflarestorage.com/${filename}`;

    return Response.json({
      success: true,
      filename,
      url: publicUrl,
      size: file.size,
      type: file.type,
    });
  } catch (error) {
    console.error("Upload error:", error);
    return Response.json(
      { error: "Failed to upload file" },
      { status: 500 }
    );
  }
}

// GET /api/upload/[filename] - Get file from R2
export async function GET(
  request: NextRequest,
  { params }: { params: { filename: string } }
) {
  const { env } = getRequestContext();

  try {
    // @ts-ignore - BUCKET is defined in wrangler.toml
    const object = await env.BUCKET.get(params.filename);

    if (!object) {
      return Response.json({ error: "File not found" }, { status: 404 });
    }

    // Return file with appropriate headers
    return new Response(object.body, {
      headers: {
        "Content-Type": object.httpMetadata?.contentType || "application/octet-stream",
        "Cache-Control": "public, max-age=31536000",
        "ETag": object.httpEtag,
      },
    });
  } catch (error) {
    console.error("Download error:", error);
    return Response.json(
      { error: "Failed to retrieve file" },
      { status: 500 }
    );
  }
}

// DELETE /api/upload/[filename] - Delete file from R2
export async function DELETE(
  request: NextRequest,
  { params }: { params: { filename: string } }
) {
  const session = await auth();
  if (!session) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { env } = getRequestContext();

  // Verify user owns the file (filename starts with user ID)
  if (!params.filename.startsWith(`${session?.user?.id}/`)) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    // @ts-ignore - BUCKET is defined in wrangler.toml
    await env.BUCKET.delete(params.filename);
    return Response.json({ message: "File deleted successfully" });
  } catch (error) {
    console.error("Delete error:", error);
    return Response.json(
      { error: "Failed to delete file" },
      { status: 500 }
    );
  }
}

// Client-side upload component example
// components/FileUpload.tsx
/*
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';

export function FileUpload() {
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadedUrl, setUploadedUrl] = useState<string | null>(null);

  const handleUpload = async () => {
    if (!file) return;

    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();
      
      if (response.ok) {
        setUploadedUrl(data.url);
        alert('File uploaded successfully!');
      } else {
        alert(`Upload failed: ${data.error}`);
      }
    } catch (error) {
      alert('Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <input
        type="file"
        onChange={(e) => setFile(e.target.files?.[0] || null)}
        accept="image/*"
      />
      <Button onClick={handleUpload} disabled={!file || uploading}>
        {uploading ? 'Uploading...' : 'Upload'}
      </Button>
      {uploadedUrl && (
        <div>
          <p>Uploaded!</p>
          <img src={uploadedUrl} alt="Uploaded" />
        </div>
      )}
    </div>
  );
}
*/
