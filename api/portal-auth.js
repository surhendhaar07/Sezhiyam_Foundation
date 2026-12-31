const crypto = require('node:crypto');
const { getCollection, setCollection, readJsonBody } = require('./_supabase');

const COLLECTION_KEY = 'portal_admins';

function getTokenSecret() {
  return (
    process.env.PORTAL_AUTH_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    process.env.RAZORPAY_KEY_SECRET ||
    'szf-ephemeral-secret'
  );
}

function hashPassword(password, salt) {
  const useSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(password), useSalt, 64).toString('hex');
  return `${useSalt}:${derived}`;
}

function verifyPassword(password, storedHash, legacyPlain) {
  if (storedHash && String(storedHash).includes(':')) {
    const [salt, expectedHex] = String(storedHash).split(':');
    const derivedHex = crypto.scryptSync(String(password), salt, 64).toString('hex');
    const a = Buffer.from(derivedHex, 'hex');
    const b = Buffer.from(expectedHex, 'hex');
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  }
  if (legacyPlain) {
    const a = Buffer.from(String(password), 'utf8');
    const b = Buffer.from(String(legacyPlain), 'utf8');
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  }
  return false;
}

function signToken(payload) {
  const body = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getTokenSecret())
    .update(body)
    .digest('base64url');
  return `${body}.${sig}`;
}

function verifyToken(token) {
  if (!token || !String(token).includes('.')) return null;
  const [body, sig] = String(token).split('.');
  const expected = crypto
    .createHmac('sha256', getTokenSecret())
    .update(body)
    .digest('base64url');
  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (parsed.exp && Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

function sanitizeUser(u) {
  return {
    id: u.id,
    name: u.name || u.email,
    email: u.email,
    role: u.role || 'Supervisor',
    createdAt: u.createdAt || null,
    fromEnv: Boolean(u.fromEnv),
  };
}

function getEnvAccounts() {
  const list = [];
  const adminEmail = (process.env.PORTAL_ADMIN_EMAIL || '').trim().toLowerCase();
  const adminPass = process.env.PORTAL_ADMIN_PASSWORD || '';
  if (adminEmail && adminPass) {
    list.push({
      id: 'SF-ENV-ADMIN',
      name: process.env.PORTAL_ADMIN_NAME || 'Primary Admin',
      email: adminEmail,
      passwordPlain: adminPass,
      role: 'Admin',
      fromEnv: true,
    });
  }
  const supEmail = (process.env.PORTAL_SUPERVISOR_EMAIL || '').trim().toLowerCase();
  const supPass = process.env.PORTAL_SUPERVISOR_PASSWORD || '';
  if (supEmail && supPass) {
    list.push({
      id: 'SF-ENV-SUP',
      name: process.env.PORTAL_SUPERVISOR_NAME || 'Supervisor',
      email: supEmail,
      passwordPlain: supPass,
      role: 'Supervisor',
      fromEnv: true,
    });
  }
  return list;
}

async function loadDbAccounts() {
  const res = await getCollection(COLLECTION_KEY);
  return Array.isArray(res.data) ? res.data : [];
}

function getBearerToken(req, body) {
  const auth = req.headers.authorization || '';
  if (auth.startsWith('Bearer ')) return auth.slice(7).trim();
  return body && body.token ? String(body.token) : '';
}

function requireAdmin(req, body) {
  const claims = verifyToken(getBearerToken(req, body));
  if (!claims || String(claims.role || '').toLowerCase() !== 'admin') {
    return null;
  }
  return claims;
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, max-age=0');

  if (req.method === 'GET') {
    try {
      const [dbAccounts] = await Promise.all([loadDbAccounts()]);
      const envAccounts = getEnvAccounts();
      const total = dbAccounts.length + envAccounts.length;
      return res.status(200).json({
        needsSetup: total === 0,
        envConfigured: envAccounts.length > 0,
        accountCount: total,
      });
    } catch (err) {
      return res.status(500).json({ error: err.message || 'Auth check failed' });
    }
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const body = await readJsonBody(req);
    const action = String(body.action || '').trim().toLowerCase();

    if (action === 'setup') {
      const dbAccounts = await loadDbAccounts();
      const envAccounts = getEnvAccounts();
      if (dbAccounts.length > 0 || envAccounts.length > 0) {
        return res.status(403).json({
          success: false,
          error: 'Setup is already complete. Please sign in with an existing Admin account.',
        });
      }
      const name = String(body.name || 'Primary Admin').trim();
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      if (!email || !email.includes('@') || password.length < 6) {
        return res.status(400).json({
          success: false,
          error: 'Please enter a valid email and a password of at least 6 characters.',
        });
      }
      const newAdmin = {
        id: 'SF-ADM-' + Date.now().toString().slice(-5),
        name,
        email,
        role: 'Admin',
        passwordHash: hashPassword(password),
        createdAt: new Date().toISOString(),
      };
      const saveRes = await setCollection(COLLECTION_KEY, [newAdmin]);
      if (!saveRes.ok) {
        return res.status(500).json({ success: false, error: saveRes.error || 'Could not save admin account.' });
      }
      const safe = sanitizeUser(newAdmin);
      const token = signToken({ ...safe, exp: Date.now() + 7 * 24 * 3600 * 1000 });
      return res.status(200).json({ success: true, user: safe, token });
    }

    if (action === 'login') {
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      if (!email || !password) {
        return res.status(400).json({ success: false, error: 'Email and password are required.' });
      }

      const dbAccounts = await loadDbAccounts();
      const envAccounts = getEnvAccounts();

      let matched = dbAccounts.find((a) => String(a.email || '').toLowerCase() === email);
      if (matched) {
        const ok = verifyPassword(password, matched.passwordHash, matched.password);
        if (!ok) {
          return res.status(401).json({ success: false, error: 'Invalid email or password.' });
        }
        // Automatically upgrade legacy plaintext password to scrypt hash
        if (!matched.passwordHash && matched.password) {
          matched.passwordHash = hashPassword(password);
          delete matched.password;
          await setCollection(COLLECTION_KEY, dbAccounts).catch(() => {});
        }
        const safe = sanitizeUser(matched);
        const token = signToken({ ...safe, exp: Date.now() + 7 * 24 * 3600 * 1000 });
        return res.status(200).json({ success: true, user: safe, token });
      }

      const envMatch = envAccounts.find((a) => a.email === email);
      if (envMatch && verifyPassword(password, null, envMatch.passwordPlain)) {
        const safe = sanitizeUser(envMatch);
        const token = signToken({ ...safe, exp: Date.now() + 7 * 24 * 3600 * 1000 });
        return res.status(200).json({ success: true, user: safe, token });
      }

      return res.status(401).json({ success: false, error: 'Invalid email or password.' });
    }

    // All remaining actions require a valid Admin token
    const claims = requireAdmin(req, body);
    if (!claims) {
      return res.status(401).json({ success: false, error: 'Admin authorization required. Please sign in again.' });
    }

    if (action === 'list') {
      const dbAccounts = await loadDbAccounts();
      const envAccounts = getEnvAccounts();
      const all = [...envAccounts.map(sanitizeUser), ...dbAccounts.map(sanitizeUser)];
      return res.status(200).json({ success: true, accounts: all });
    }

    if (action === 'create') {
      const name = String(body.name || '').trim();
      const email = String(body.email || '').trim().toLowerCase();
      const role = String(body.role || 'Supervisor').trim() === 'Admin' ? 'Admin' : 'Supervisor';
      const password = String(body.password || '');

      if (!name || !email || !email.includes('@') || password.length < 6) {
        return res.status(400).json({
          success: false,
          error: 'Name, valid Email, and password (min 6 characters) are required.',
        });
      }

      const dbAccounts = await loadDbAccounts();
      const envAccounts = getEnvAccounts();
      if (
        dbAccounts.some((a) => String(a.email || '').toLowerCase() === email) ||
        envAccounts.some((a) => a.email === email)
      ) {
        return res.status(409).json({ success: false, error: 'An account with this email already exists.' });
      }

      const acc = {
        id: (role === 'Supervisor' ? 'SF-SUP-' : 'SF-ADM-') + Date.now().toString().slice(-5),
        name,
        email,
        role,
        passwordHash: hashPassword(password),
        createdAt: new Date().toISOString(),
      };
      dbAccounts.push(acc);
      const saveRes = await setCollection(COLLECTION_KEY, dbAccounts);
      if (!saveRes.ok) {
        return res.status(500).json({ success: false, error: saveRes.error || 'Could not save account.' });
      }
      return res.status(200).json({
        success: true,
        accounts: [...envAccounts.map(sanitizeUser), ...dbAccounts.map(sanitizeUser)],
      });
    }

    if (action === 'update') {
      const id = String(body.id || '').trim();
      const name = String(body.name || '').trim();
      const email = String(body.email || '').trim().toLowerCase();
      const role = String(body.role || 'Supervisor').trim() === 'Admin' ? 'Admin' : 'Supervisor';
      const newPassword = String(body.password || '');

      if (!id || !name || !email || !email.includes('@')) {
        return res.status(400).json({ success: false, error: 'Account ID, Name, and valid Email are required.' });
      }
      if (newPassword && newPassword.length < 6) {
        return res.status(400).json({ success: false, error: 'New password must be at least 6 characters.' });
      }

      const dbAccounts = await loadDbAccounts();
      const envAccounts = getEnvAccounts();
      const idx = dbAccounts.findIndex((a) => a.id === id);
      if (idx < 0) {
        return res.status(404).json({
          success: false,
          error: 'Account not found (environment-variable accounts must be updated in Vercel settings).',
        });
      }

      if (
        dbAccounts.some((a, i) => i !== idx && String(a.email || '').toLowerCase() === email) ||
        envAccounts.some((a) => a.email === email)
      ) {
        return res.status(409).json({ success: false, error: 'Another account already uses this email.' });
      }

      dbAccounts[idx] = {
        ...dbAccounts[idx],
        name,
        email,
        role,
        updatedAt: new Date().toISOString(),
        ...(newPassword ? { passwordHash: hashPassword(newPassword) } : {}),
      };
      delete dbAccounts[idx].password;

      const saveRes = await setCollection(COLLECTION_KEY, dbAccounts);
      if (!saveRes.ok) {
        return res.status(500).json({ success: false, error: saveRes.error || 'Could not update account.' });
      }
      return res.status(200).json({
        success: true,
        accounts: [...envAccounts.map(sanitizeUser), ...dbAccounts.map(sanitizeUser)],
      });
    }

    if (action === 'delete') {
      const id = String(body.id || '').trim();
      const dbAccounts = await loadDbAccounts();
      const envAccounts = getEnvAccounts();
      const idx = dbAccounts.findIndex((a) => a.id === id);
      if (idx < 0) {
        return res.status(404).json({ success: false, error: 'Account not found.' });
      }
      if (dbAccounts[idx].email === claims.email) {
        return res.status(400).json({ success: false, error: 'You cannot delete the account you are signed in with.' });
      }
      dbAccounts.splice(idx, 1);
      const saveRes = await setCollection(COLLECTION_KEY, dbAccounts);
      if (!saveRes.ok) {
        return res.status(500).json({ success: false, error: saveRes.error || 'Could not delete account.' });
      }
      return res.status(200).json({
        success: true,
        accounts: [...envAccounts.map(sanitizeUser), ...dbAccounts.map(sanitizeUser)],
      });
    }

    return res.status(400).json({ success: false, error: 'Unknown auth action.' });
  } catch (err) {
    console.error('[api/portal-auth] Error:', err);
    return res.status(500).json({ success: false, error: err.message || 'Auth server error.' });
  }
};
