const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const BASE_DIR = __dirname;
const PROJECTS_DIR = path.join(BASE_DIR, 'projects');

function slugifyProjectName(name) {
    if (!name || typeof name !== 'string') return 'untitled-project';
    const cleaned = name
        .toLowerCase()
        .replace(/—/g, '-')
        .replace(/&/g, 'and')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
    return cleaned || 'untitled-project';
}

function sanitizeUploadFileName(originalName, fallbackBase, ext) {
    let base = '';
    if (originalName && typeof originalName === 'string') {
        const parsed = path.parse(originalName);
        base = parsed.name
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '');
    }
    if (!base) {
        base = String(fallbackBase || `file-${Date.now()}`)
            .toLowerCase()
            .replace(/[^a-z0-9_-]+/g, '-');
    }
    return `${base}.${ext}`;
}

function ensureProjectFolders(projectSlug) {
    const safeSlug = slugifyProjectName(projectSlug);
    const projectRoot = path.join(PROJECTS_DIR, safeSlug);
    const imagesDir = path.join(projectRoot, 'images');
    const reportsDir = path.join(projectRoot, 'reports');
    fs.mkdirSync(imagesDir, { recursive: true });
    fs.mkdirSync(reportsDir, { recursive: true });
    return { safeSlug, projectRoot, imagesDir, reportsDir };
}

const MIME_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.svg': 'image/svg+xml',
    '.webp': 'image/webp',
    '.ico': 'image/x-icon',
    '.xml': 'application/xml',
    '.txt': 'text/plain; charset=utf-8',
    '.woff2': 'font/woff2',
    '.woff': 'font/woff',
    '.ttf': 'font/ttf',
    '.pdf': 'application/pdf'
};

const server = http.createServer((req, res) => {
    // Enable CORS
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') {
        res.writeHead(204);
        return res.end();
    }

    const parsedUrl = new URL(req.url, `http://localhost:${PORT}`);
    let pathname = decodeURIComponent(parsedUrl.pathname);

    // API: Upload photo or report directly to disk (per-project folder when projectSlug is supplied)
    if (req.method === 'POST' && pathname === '/api/upload') {
        let body = '';
        req.on('data', chunk => { body += chunk; });
        req.on('end', () => {
            try {
                const { photoId, dataUrl, projectSlug, assetType, fileName } = JSON.parse(body);
                if (!photoId || !dataUrl) {
                    res.writeHead(400, { 'Content-Type': 'application/json' });
                    return res.end(JSON.stringify({ error: 'Missing photoId or dataUrl' }));
                }

                const matches = dataUrl.match(/^data:([a-zA-Z0-9\/\-+.]+);base64,(.+)$/);
                if (!matches) {
                    res.writeHead(400, { 'Content-Type': 'application/json' });
                    return res.end(JSON.stringify({ error: 'Invalid dataUrl format' }));
                }

                const mimeType = matches[1].toLowerCase();
                let ext = 'bin';
                if (mimeType === 'application/pdf') {
                    ext = 'pdf';
                } else if (mimeType.startsWith('image/')) {
                    ext = mimeType.replace('image/', '');
                    if (ext === 'jpeg') ext = 'jpg';
                } else {
                    ext = mimeType.split('/')[1] || 'bin';
                }
                const base64Data = matches[2];
                const buffer = Buffer.from(base64Data, 'base64');

                // If projectSlug is provided, save inside projects/<projectSlug>/<images|reports>/
                if (projectSlug && typeof projectSlug === 'string' && projectSlug.trim()) {
                    const isReport = assetType === 'reports' || mimeType === 'application/pdf' || String(photoId).startsWith('report-');
                    const subFolder = isReport ? 'reports' : 'images';
                    const { safeSlug, imagesDir, reportsDir } = ensureProjectFolders(projectSlug.trim());
                    const targetDir = isReport ? reportsDir : imagesDir;

                    let finalFilename = sanitizeUploadFileName(fileName, photoId, ext);
                    let filePath = path.join(targetDir, finalFilename);
                    if (fs.existsSync(filePath)) {
                        const parsed = path.parse(finalFilename);
                        finalFilename = `${parsed.name}-${Date.now().toString().slice(-6)}${parsed.ext}`;
                        filePath = path.join(targetDir, finalFilename);
                    }

                    fs.writeFileSync(filePath, buffer);
                    const assetUrl = `projects/${safeSlug}/${subFolder}/${finalFilename}`;
                    res.writeHead(200, { 'Content-Type': 'application/json' });
                    return res.end(JSON.stringify({ url: assetUrl, filename: finalFilename, folder: `projects/${safeSlug}/${subFolder}` }));
                }

                // Default flat upload behavior (team portraits, hero/about images, etc.)
                const filename = `${photoId}.${ext}`;
                const uploadDir = path.join(BASE_DIR, 'images', 'uploads');
                if (!fs.existsSync(uploadDir)) {
                    fs.mkdirSync(uploadDir, { recursive: true });
                }

                const filePath = path.join(uploadDir, filename);
                fs.writeFileSync(filePath, buffer);

                // Update manifest.json
                const manifestPath = path.join(BASE_DIR, 'images', 'manifest.json');
                let manifest = {};
                if (fs.existsSync(manifestPath)) {
                    try {
                        manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
                    } catch (e) {}
                }
                const assetUrl = `images/uploads/${filename}?v=${Date.now()}`;
                manifest[photoId] = assetUrl;
                fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));

                res.writeHead(200, { 'Content-Type': 'application/json' });
                return res.end(JSON.stringify({ url: assetUrl, filename }));
            } catch (err) {
                console.error('Upload error:', err);
                res.writeHead(500, { 'Content-Type': 'application/json' });
                return res.end(JSON.stringify({ error: err.message }));
            }
        });
        return;
    }

    // API: Move draft project folder to final named project folder
    if (req.method === 'POST' && pathname === '/api/move-project-folder') {
        let body = '';
        req.on('data', chunk => { body += chunk; });
        req.on('end', () => {
            try {
                const { fromSlug, toSlug } = JSON.parse(body);
                if (!fromSlug || !toSlug) {
                    res.writeHead(400, { 'Content-Type': 'application/json' });
                    return res.end(JSON.stringify({ error: 'Missing fromSlug or toSlug' }));
                }
                const safeFrom = slugifyProjectName(fromSlug);
                const safeTo = slugifyProjectName(toSlug);
                const fromRoot = path.join(PROJECTS_DIR, safeFrom);
                if (safeFrom === safeTo || !fs.existsSync(fromRoot)) {
                    ensureProjectFolders(safeTo);
                    res.writeHead(200, { 'Content-Type': 'application/json' });
                    return res.end(JSON.stringify({
                        fromPrefix: `projects/${safeFrom}/`,
                        toPrefix: `projects/${safeTo}/`
                    }));
                }

                const { imagesDir: toImages, reportsDir: toReports } = ensureProjectFolders(safeTo);
                for (const [sub, destDir] of [['images', toImages], ['reports', toReports]]) {
                    const srcSub = path.join(fromRoot, sub);
                    if (fs.existsSync(srcSub)) {
                        for (const f of fs.readdirSync(srcSub)) {
                            const srcFile = path.join(srcSub, f);
                            let destFile = path.join(destDir, f);
                            if (fs.existsSync(destFile)) {
                                const parsed = path.parse(f);
                                destFile = path.join(destDir, `${parsed.name}-${Date.now().toString().slice(-5)}${parsed.ext}`);
                            }
                            fs.renameSync(srcFile, destFile);
                        }
                    }
                }
                fs.rmSync(fromRoot, { recursive: true, force: true });

                res.writeHead(200, { 'Content-Type': 'application/json' });
                return res.end(JSON.stringify({
                    fromPrefix: `projects/${safeFrom}/`,
                    toPrefix: `projects/${safeTo}/`
                }));
            } catch (err) {
                res.writeHead(500, { 'Content-Type': 'application/json' });
                return res.end(JSON.stringify({ error: err.message }));
            }
        });
        return;
    }

    // API: Reset photo
    if (req.method === 'POST' && pathname === '/api/reset') {
        let body = '';
        req.on('data', chunk => { body += chunk; });
        req.on('end', () => {
            try {
                const { photoId } = JSON.parse(body);
                const manifestPath = path.join(BASE_DIR, 'images', 'manifest.json');
                if (fs.existsSync(manifestPath)) {
                    let manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
                    delete manifest[photoId];
                    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
                }
                res.writeHead(200, { 'Content-Type': 'application/json' });
                return res.end(JSON.stringify({ success: true }));
            } catch (err) {
                res.writeHead(500, { 'Content-Type': 'application/json' });
                return res.end(JSON.stringify({ error: err.message }));
            }
        });
        return;
    }

    // API: Donations
    if (req.method === 'POST' && pathname === '/api/donations') {
        let body = '';
        req.on('data', chunk => { body += chunk; });
        req.on('end', () => {
            try {
                const donation = JSON.parse(body);
                const dataDir = path.join(BASE_DIR, 'data');
                if (!fs.existsSync(dataDir)) {
                    fs.mkdirSync(dataDir, { recursive: true });
                }
                const donationsPath = path.join(dataDir, 'donations.json');
                let donations = [];
                if (fs.existsSync(donationsPath)) {
                    try {
                        donations = JSON.parse(fs.readFileSync(donationsPath, 'utf-8'));
                    } catch (e) {}
                }
                donations.unshift(donation);
                fs.writeFileSync(donationsPath, JSON.stringify(donations, null, 2));

                res.writeHead(200, { 'Content-Type': 'application/json' });
                return res.end(JSON.stringify({ success: true, donation }));
            } catch (err) {
                res.writeHead(500, { 'Content-Type': 'application/json' });
                return res.end(JSON.stringify({ error: err.message }));
            }
        });
        return;
    }

    if (req.method === 'GET' && pathname === '/api/donations') {
        const donationsPath = path.join(BASE_DIR, 'data', 'donations.json');
        let donations = [];
        if (fs.existsSync(donationsPath)) {
            try {
                donations = JSON.parse(fs.readFileSync(donationsPath, 'utf-8'));
            } catch (e) {}
        }
        res.writeHead(200, { 'Content-Type': 'application/json' });
        return res.end(JSON.stringify({ donations }));
    }

    // API: Config (Razorpay key, etc)
    if (req.method === 'GET' && pathname === '/api/config') {
        const configPath = path.join(BASE_DIR, 'data', 'config.json');
        let config = { razorpayKey: 'rzp_test_51MockSezhiyam' };
        if (fs.existsSync(configPath)) {
            try {
                config = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
            } catch (e) {}
        }
        res.writeHead(200, { 'Content-Type': 'application/json' });
        return res.end(JSON.stringify(config));
    }

    // Generic JSON Data Store API: /api/content/:collection (nalam, team, news, locations, reports, etc.)
    if (pathname.startsWith('/api/content/')) {
        const collection = pathname.replace('/api/content/', '').replace(/[^a-zA-Z0-9_-]/g, '');
        if (!collection) {
            res.writeHead(400, { 'Content-Type': 'application/json' });
            return res.end(JSON.stringify({ error: 'Invalid collection name' }));
        }

        const dataDir = path.join(BASE_DIR, 'data');
        if (!fs.existsSync(dataDir)) {
            fs.mkdirSync(dataDir, { recursive: true });
        }
        const collectionFile = path.join(dataDir, `${collection}.json`);

        if (req.method === 'GET') {
            if (fs.existsSync(collectionFile)) {
                try {
                    let raw = fs.readFileSync(collectionFile, 'utf-8');
                    if (raw.charCodeAt(0) === 0xFEFF) {
                        raw = raw.slice(1);
                    }
                    const data = JSON.parse(raw);
                    res.writeHead(200, { 'Content-Type': 'application/json' });
                    return res.end(JSON.stringify({ data }));
                } catch (e) {
                    res.writeHead(500, { 'Content-Type': 'application/json' });
                    return res.end(JSON.stringify({ error: 'Failed to read data: ' + e.message }));
                }
            } else {
                res.writeHead(200, { 'Content-Type': 'application/json' });
                return res.end(JSON.stringify({ data: null }));
            }
        }

        if (req.method === 'POST') {
            let body = '';
            req.on('data', chunk => { body += chunk; });
            req.on('end', () => {
                try {
                    const parsed = JSON.parse(body);
                    const payload = parsed.data !== undefined ? parsed.data : parsed;
                    if ((collection === 'projects' || collection === 'nalam') && Array.isArray(payload)) {
                        for (const item of payload) {
                            const name = item && (item.fullTitle || item.title);
                            if (name) {
                                ensureProjectFolders(name);
                            }
                        }
                    }
                    fs.writeFileSync(collectionFile, JSON.stringify(payload, null, 2));
                    res.writeHead(200, { 'Content-Type': 'application/json' });
                    return res.end(JSON.stringify({ success: true }));
                } catch (err) {
                    res.writeHead(400, { 'Content-Type': 'application/json' });
                    return res.end(JSON.stringify({ error: 'Invalid JSON payload: ' + err.message }));
                }
            });
            return;
        }
    }

    if (req.method === 'POST' && pathname === '/api/config') {
        let body = '';
        req.on('data', chunk => { body += chunk; });
        req.on('end', () => {
            try {
                const newConfig = JSON.parse(body);
                const dataDir = path.join(BASE_DIR, 'data');
                if (!fs.existsSync(dataDir)) {
                    fs.mkdirSync(dataDir, { recursive: true });
                }
                const configPath = path.join(dataDir, 'config.json');
                let config = {};
                if (fs.existsSync(configPath)) {
                    try {
                        config = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
                    } catch (e) {}
                }
                Object.assign(config, newConfig);
                fs.writeFileSync(configPath, JSON.stringify(config, null, 2));

                res.writeHead(200, { 'Content-Type': 'application/json' });
                return res.end(JSON.stringify({ success: true, config }));
            } catch (err) {
                res.writeHead(500, { 'Content-Type': 'application/json' });
                return res.end(JSON.stringify({ error: err.message }));
            }
        });
        return;
    }

    // Default file routing
    if (pathname === '/') {
        pathname = '/index.html';
    }

    let filePath = path.join(BASE_DIR, pathname);

    // Prevent directory traversal
    if (!filePath.startsWith(BASE_DIR)) {
        res.writeHead(403);
        return res.end('Access Denied');
    }

    // If directory, try index.html
    if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
        filePath = path.join(filePath, 'index.html');
    }

    if (!fs.existsSync(filePath)) {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        return res.end('404 Not Found: ' + pathname);
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    try {
        const fileContent = fs.readFileSync(filePath);
        res.writeHead(200, { 'Content-Type': contentType });
        res.end(fileContent);
    } catch (err) {
        res.writeHead(500, { 'Content-Type': 'text/plain' });
        res.end('Internal Server Error: ' + err.message);
    }
});

server.listen(PORT, () => {
    console.log(`===============================================`);
    console.log(`  Sezhiyam Foundation Server Running:`);
    console.log(`  Local URL:   http://localhost:${PORT}`);
    console.log(`  Our Projects: http://localhost:${PORT}/projects.html`);
    console.log(`  Admin:       http://localhost:${PORT}/#admin`);
    console.log(`===============================================`);
});
