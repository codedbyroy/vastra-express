import { createHash } from 'node:crypto';
import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';

export async function POST(request: Request) {
  if (!await requireAdmin()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const secret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !secret) return NextResponse.json({ error: 'Cloudinary is not configured yet. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.' }, { status: 503 });
  const maxBodySize = 9 * 1024 * 1024;
  const tooLarge = () => NextResponse.json({ error: 'Payload Too Large' }, { status: 413 });
  const contentLength = request.headers.get('content-length');
  if (contentLength !== null && Number(contentLength) > maxBodySize) return tooLarge();

  const chunks: Uint8Array[] = [];
  let bodySize = 0;
  const reader = request.body?.getReader();
  if (reader) {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bodySize += value.byteLength;
      if (bodySize > maxBodySize) {
        void reader.cancel().catch(() => {});
        return tooLarge();
      }
      chunks.push(value);
    }
  }
  const body = Buffer.concat(chunks, bodySize);
  const form = await new Response(body, { headers: request.headers }).formData().catch(() => null);
  const file = form?.get('file');
  if (!(file instanceof File) || !file.type.startsWith('image/') || file.size === 0 || file.size > 8 * 1024 * 1024) return NextResponse.json({ error: 'Choose an image no larger than 8 MB.' }, { status: 400 });
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const signature = createHash('sha1').update(`folder=vastra-express&timestamp=${timestamp}${secret}`).digest('hex');
  const upload = new FormData();
  upload.append('file', file);
  upload.append('folder', 'vastra-express');
  upload.append('timestamp', timestamp);
  upload.append('api_key', apiKey);
  upload.append('signature', signature);
  try {
    const response = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`, { method: 'POST', body: upload });
    const data = await response.json();
    if (!response.ok && typeof data?.error?.message === 'string') return NextResponse.json({ error: `Cloudinary error: ${data.error.message}` }, { status: 502 });
    if (!response.ok || typeof data.secure_url !== 'string' || typeof data.public_id !== 'string') throw new Error('Upload failed');
    return NextResponse.json({ url: data.secure_url, publicId: data.public_id });
  } catch {
    return NextResponse.json({ error: 'Image upload failed. Please try again.' }, { status: 502 });
  }
}
