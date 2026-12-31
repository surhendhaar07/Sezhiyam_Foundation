const { getSupabaseConfig, buildHeaders, readJsonBody } = require('./_supabase');

const BUCKET_NAME = 'site-uploads';

function sanitizeSegment(str, fallback = 'member') {
  return (
    String(str || fallback)
      .toLowerCase()
      .replace(/[^a-z0-9._-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 80) || fallback
  );
}

function getExtensionFromMime(mime) {
  const m = String(mime || '').toLowerCase().split(';')[0].trim();
  if (m === 'image/jpeg' || m === 'image/jpg') return 'jpg';
  if (m === 'image/png') return 'png';
  if (m === 'image/webp') return 'webp';
  if (m === 'image/gif') return 'gif';
  if (m === 'image/heic') return 'heic';
  return 'jpg';
}

function extractDriveId(rawUrl) {
  const s = String(rawUrl || '').trim();
  if (!s) return '';
  let m = s.match(/[?&]id=([A-Za-z0-9_-]{10,})/);
  if (m) return m[1];
  m = s.match(/\/file\/d\/([A-Za-z0-9_-]{10,})/);
  if (m) return m[1];
  m = s.match(/lh3\.googleusercontent\.com\/d\/([A-Za-z0-9_-]{10,})/);
  if (m) return m[1];
  return '';
}

function buildCandidateUrls(rawUrl) {
  const driveId = extractDriveId(rawUrl);
  if (driveId) {
    return [
      `https://lh3.googleusercontent.com/d/${driveId}=w800`,
      `https://drive.google.com/thumbnail?id=${driveId}&sz=w800`,
      `https://drive.google.com/uc?export=download&id=${driveId}`,
      `https://drive.usercontent.google.com/download?id=${driveId}&export=download&authuser=0`,
    ];
  }
  return [String(rawUrl || '').trim()];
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
  if (createRes.ok || createRes.status === 409) return { ok: true };
  const errText = await createRes.text().catch(() => '');
  return { ok: false, error: errText || `Could not create bucket (${createRes.status})` };
}

async function fetchImageBuffer(candidates) {
  const ua = 'Mozilla/5.0 (compatible; SezhiyamFoundationBot/1.0)';
  let lastError = 'No image URL responded';

  for (const candidate of candidates) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 12000);
      const r = await fetch(candidate, {
        method: 'GET',
        redirect: 'follow',
        headers: {
          'User-Agent': ua,
          Accept: 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8',
        },
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (!r.ok) {
        lastError = `HTTP ${r.status} from ${candidate}`;
        continue;
      }

      const contentType = String(r.headers.get('content-type') || '').toLowerCase();
      const arr = await r.arrayBuffer();
      const buf = Buffer.from(arr);

      // Ignore empty files or HTML error/login pages
      if (buf.length < 512) {
        lastError = `File too small (${buf.length} bytes) from ${candidate}`;
        continue;
      }
      if (contentType.includes('text/html') || contentType.includes('application/json')) {
        lastError = `Received non-image (${contentType}) — check Drive sharing access`;
        continue;
      }

      // Sniff MIME if generic octet-stream
      let mime = contentType.split(';')[0].trim();
      if (!mime.startsWith('image/')) {
        if (buf[0] === 0xff && buf[1] === 0xd8) mime = 'image/jpeg';
        else if (buf[0] === 0x89 && buf[1] === 0x50) mime = 'image/png';
        else if (buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46) mime = 'image/webp';
        else if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46) mime = 'image/gif';
        else {
          lastError = `Unsupported content type (${contentType})`;
          continue;
        }
      }

      return { ok: true, buffer: buf, mimeType: mime, source: candidate };
    } catch (err) {
      lastError = err.message || 'Fetch error';
    }
  }
  return { ok: false, error: lastError };
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, max-age=0');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { url: sbUrl, key, configured } = getSupabaseConfig();
  if (!configured) {
    return res.status(503).json({
      success: false,
      error: 'Supabase environment variables are not configured on Vercel.',
    });
  }

  try {
    const body = await readJsonBody(req);
    const sourceUrl = String(body.url || '').trim();
    const memberId = sanitizeSegment(body.memberId || body.fileName || `member-${Date.now()}`);

    if (!sourceUrl) {
      return res.status(400).json({ success: false, error: 'Missing image URL' });
    }

    // Already mirrored into this Supabase storage bucket
    if (sourceUrl.includes(`/storage/v1/object/public/${BUCKET_NAME}/`)) {
      return res.status(200).json({
        success: true,
        url: sourceUrl,
        alreadyMirrored: true,
      });
    }

    if (!/^https?:\/\//i.test(sourceUrl)) {
      return res.status(400).json({ success: false, error: 'URL must start with http:// or https://' });
    }

    const fetched = await fetchImageBuffer(buildCandidateUrls(sourceUrl));
    if (!fetched.ok) {
      return res.status(422).json({
        success: false,
        error: fetched.error || 'Could not download image from source URL',
      });
    }

    const bucketStatus = await ensurePublicBucket(sbUrl, key);
    if (!bucketStatus.ok) {
      return res.status(500).json({ success: false, error: bucketStatus.error });
    }

    const ext = getExtensionFromMime(fetched.mimeType);
    const storagePath = `members/${memberId}/avatar.${ext}`;

    const uploadHeaders = {
      apikey: key,
      'Content-Type': fetched.mimeType,
      'x-upsert': 'true',
      'cache-control': '31536000',
    };
    if (key.startsWith('eyJ')) {
      uploadHeaders.Authorization = `Bearer ${key}`;
    }

    const uploadRes = await fetch(`${sbUrl}/storage/v1/object/${BUCKET_NAME}/${storagePath}`, {
      method: 'POST',
      headers: uploadHeaders,
      body: fetched.buffer,
    });

    if (!uploadRes.ok) {
      const errText = await uploadRes.text().catch(() => '');
      return res.status(uploadRes.status || 500).json({
        success: false,
        error: errText || `Supabase upload failed (${uploadRes.status})`,
      });
    }

    const publicUrl = `${sbUrl}/storage/v1/object/public/${BUCKET_NAME}/${storagePath}`;
    return res.status(200).json({
      success: true,
      url: publicUrl,
      path: storagePath,
      source: fetched.source,
    });
  } catch (err) {
    console.error('[api/mirror-photo] Error:', err);
    return res.status(500).json({
      success: false,
      error: err.message || 'Mirror failed',
    });
  }
};
