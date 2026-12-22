const { getSupabaseConfig, buildHeaders, readJsonBody } = require('./_supabase');

const BUCKET_NAME = 'site-uploads';

function sanitizeSegment(str, fallback = 'file') {
  return (
    String(str || fallback)
      .toLowerCase()
      .replace(/[^a-z0-9._-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 80) || fallback
  );
}

function getExtensionFromMime(mime) {
  const m = String(mime || '').toLowerCase();
  if (m === 'image/jpeg' || m === 'image/jpg') return 'jpg';
  if (m === 'image/png') return 'png';
  if (m === 'image/webp') return 'webp';
  if (m === 'image/gif') return 'gif';
  if (m === 'image/svg+xml') return 'svg';
  if (m === 'application/pdf') return 'pdf';
  return 'bin';
}

async function ensurePublicBucket(url, key) {
  const checkRes = await fetch(`${url}/storage/v1/bucket/${BUCKET_NAME}`, {
    method: 'GET',
    headers: buildHeaders(key),
  });
  if (checkRes.ok) return { ok: true };

  const createRes = await fetch(`${url}/storage/v1/bucket`, {
    method: 'POST',
    headers: buildHeaders(key),
    body: JSON.stringify({
      id: BUCKET_NAME,
      name: BUCKET_NAME,
      public: true,
      file_size_limit: 10485760,
    }),
  });

  if (createRes.ok || createRes.status === 409) {
    return { ok: true };
  }

  const errText = await createRes.text().catch(() => '');
  return { ok: false, error: errText || `Could not create storage bucket (${createRes.status})` };
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, max-age=0');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { url, key, configured } = getSupabaseConfig();
  if (!configured) {
    return res.status(503).json({
      success: false,
      error: 'Supabase environment variables are not configured on Vercel.',
    });
  }

  try {
    const body = await readJsonBody(req);
    const dataUrl = String(body.dataUrl || body.fileData || '');
    const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/s);
    if (!match) {
      return res.status(400).json({ success: false, error: 'Invalid base64 data URL' });
    }

    const mimeType = match[1];
    const base64Data = match[2];
    const buffer = Buffer.from(base64Data, 'base64');

    const bucketStatus = await ensurePublicBucket(url, key);
    if (!bucketStatus.ok) {
      console.error('[api/upload] Bucket error:', bucketStatus.error);
      return res.status(500).json({ success: false, error: bucketStatus.error });
    }

    const ext = getExtensionFromMime(mimeType);
    const projectSlug = body.projectSlug ? sanitizeSegment(body.projectSlug, '') : '';
    const assetType = body.assetType === 'reports' ? 'reports' : 'images';
    const rawName = body.fileName
      ? String(body.fileName).replace(/\.[^.]+$/, '')
      : body.photoId || `upload-${Date.now()}`;
    const safeName = sanitizeSegment(rawName, `upload-${Date.now()}`);
    const uniqueFile = `${safeName}-${Date.now()}.${ext}`;
    const storagePath = projectSlug
      ? `projects/${projectSlug}/${assetType}/${uniqueFile}`
      : `${assetType}/${uniqueFile}`;

    const uploadHeaders = {
      apikey: key,
      'Content-Type': mimeType,
      'x-upsert': 'true',
      'cache-control': '31536000',
    };
    if (key.startsWith('eyJ')) {
      uploadHeaders.Authorization = `Bearer ${key}`;
    }

    const uploadRes = await fetch(`${url}/storage/v1/object/${BUCKET_NAME}/${storagePath}`, {
      method: 'POST',
      headers: uploadHeaders,
      body: buffer,
    });

    if (!uploadRes.ok) {
      const errText = await uploadRes.text().catch(() => '');
      console.error('[api/upload] Upload failed:', uploadRes.status, errText);
      return res.status(uploadRes.status || 500).json({
        success: false,
        error: errText || `Upload failed (${uploadRes.status})`,
      });
    }

    const publicUrl = `${url}/storage/v1/object/public/${BUCKET_NAME}/${storagePath}`;
    return res.status(200).json({
      success: true,
      url: publicUrl,
      path: storagePath,
      bucket: BUCKET_NAME,
    });
  } catch (err) {
    console.error('[api/upload] Error:', err);
    return res.status(500).json({
      success: false,
      error: err.message || 'Upload failed',
    });
  }
};
