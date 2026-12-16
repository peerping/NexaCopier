import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SEED_DATA } from './seedData.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_PATH = path.join(__dirname, 'data.json');
const PORT = process.env.PORT || 4000;

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@nexacopier.com';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'NexaAdmin2026!';
const VALID_TOKENS = new Set(['nx_admin_demo_token']);

function loadDb() {
  if (!fs.existsSync(DB_PATH)) {
    fs.writeFileSync(DB_PATH, JSON.stringify(SEED_DATA, null, 2), 'utf8');
    return structuredClone(SEED_DATA);
  }
  try {
    return JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
  } catch {
    return structuredClone(SEED_DATA);
  }
}

function saveDb(db) {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf8');
}

function sendJson(res, status, payload) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  });
  res.end(JSON.stringify(payload));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 2_000_000) {
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        resolve({});
      }
    });
    req.on('error', reject);
  });
}

function isAuthorized(req) {
  const auth = req.headers.authorization || '';
  const token = auth.replace(/^Bearer\s+/i, '').trim();
  return VALID_TOKENS.has(token);
}

function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || `post-${Date.now()}`;
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    return sendJson(res, 204, {});
  }

  const url = new URL(req.url || '/', `http://localhost:${PORT}`);
  const pathname = url.pathname.replace(/\/+$/, '') || '/';
  const method = req.method || 'GET';

  try {
    const db = loadDb();

    // Health check
    if (pathname === '/api/health' && method === 'GET') {
      return sendJson(res, 200, { ok: true, service: 'NexaCopier Backend API', port: PORT });
    }

    // Admin Login
    if (pathname === '/api/admin/login' && method === 'POST') {
      const body = await readBody(req);
      if (body.email === ADMIN_EMAIL && body.password === ADMIN_PASSWORD) {
        const token = `nx_admin_${Date.now().toString(36)}`;
        VALID_TOKENS.add(token);
        return sendJson(res, 200, {
          ok: true,
          token,
          admin: { email: ADMIN_EMAIL, role: 'Super Admin' },
        });
      }
      return sendJson(res, 401, { ok: false, error: 'Invalid admin email or password.' });
    }

    // Public Bootstrap (used by homepage, pricing, blog, FAQs)
    if (pathname === '/api/public/content' && method === 'GET') {
      return sendJson(res, 200, {
        settings: db.settings,
        pricing: db.pricing,
        blog: db.blog,
        pricingFaqs: db.pricingFaqs,
        generalFaqs: db.generalFaqs,
      });
    }

    // Public Contact Inquiry Submission
    if (pathname === '/api/inquiries' && method === 'POST') {
      const body = await readBody(req);
      const inquiry = {
        id: `inq-${Date.now()}`,
        name: String(body.name || 'Anonymous'),
        phone: String(body.phone || ''),
        email: String(body.email || ''),
        subject: String(body.subject || 'General Inquiry'),
        message: String(body.message || ''),
        status: 'New',
        createdAt: new Date().toISOString().replace('T', ' ').slice(0, 19),
      };
      db.inquiries.unshift(inquiry);
      saveDb(db);
      return sendJson(res, 201, { ok: true, inquiry });
    }

    // All /api/admin/* routes require admin token
    if (pathname.startsWith('/api/admin/')) {
      if (!isAuthorized(req)) {
        return sendJson(res, 401, { ok: false, error: 'Unauthorized' });
      }

      // Full Admin Dashboard Snapshot
      if (pathname === '/api/admin/overview' && method === 'GET') {
        const totalMrr = db.users.reduce((sum, u) => sum + (Number(u.mrr) || 0), 0);
        return sendJson(res, 200, {
          stats: {
            totalUsers: db.users.length,
            activeUsers: db.users.filter((u) => u.status === 'Active').length,
            trialUsers: db.users.filter((u) => u.status === 'Trial').length,
            totalAccounts: db.accounts.length,
            connectedAccounts: db.accounts.filter((a) => a.status === 'Connected').length,
            newInquiries: db.inquiries.filter((i) => i.status === 'New').length,
            totalBlogPosts: db.blog.length,
            totalMrr,
          },
          ...db,
        });
      }

      // USERS CRUD
      if (pathname === '/api/admin/users' && method === 'POST') {
        const body = await readBody(req);
        const planLimits = { Starter: 3, 'Pro Trader': 15, 'Prop Firm Scale': 50 };
        const planMrr = { Starter: 19, 'Pro Trader': 49, 'Prop Firm Scale': 119 };
        const plan = body.plan || 'Pro Trader';
        const status = body.status || 'Active';
        const user = {
          id: `usr-${Date.now()}`,
          name: String(body.name || 'New Trader'),
          email: String(body.email || ''),
          plan,
          billing: body.billing || 'Monthly',
          status,
          accountsUsed: Number(body.accountsUsed) || 0,
          accountsLimit: planLimits[plan] || 15,
          joinedAt: new Date().toISOString().slice(0, 10),
          mrr: status === 'Active' ? (planMrr[plan] || 0) : 0,
        };
        db.users.unshift(user);
        saveDb(db);
        return sendJson(res, 201, { ok: true, user });
      }

      if (pathname.startsWith('/api/admin/users/') && (method === 'PATCH' || method === 'DELETE')) {
        const id = pathname.split('/').pop();
        if (method === 'DELETE') {
          db.users = db.users.filter((u) => u.id !== id);
          saveDb(db);
          return sendJson(res, 200, { ok: true });
        }
        const body = await readBody(req);
        const planLimits = { Starter: 3, 'Pro Trader': 15, 'Prop Firm Scale': 50 };
        const planMrr = { Starter: 19, 'Pro Trader': 49, 'Prop Firm Scale': 119 };
        db.users = db.users.map((u) => {
          if (u.id !== id) return u;
          const nextPlan = body.plan || u.plan;
          const nextStatus = body.status || u.status;
          return {
            ...u,
            ...body,
            plan: nextPlan,
            status: nextStatus,
            accountsLimit: planLimits[nextPlan] || u.accountsLimit,
            mrr: nextStatus === 'Active' ? (planMrr[nextPlan] ?? u.mrr) : 0,
          };
        });
        saveDb(db);
        return sendJson(res, 200, { ok: true });
      }

      // CLOUD ACCOUNTS CRUD
      if (pathname.startsWith('/api/admin/accounts/') && (method === 'PATCH' || method === 'DELETE')) {
        const id = pathname.split('/').pop();
        if (method === 'DELETE') {
          db.accounts = db.accounts.filter((a) => a.id !== id);
          saveDb(db);
          return sendJson(res, 200, { ok: true });
        }
        const body = await readBody(req);
        db.accounts = db.accounts.map((a) => (a.id === id ? { ...a, ...body } : a));
        saveDb(db);
        return sendJson(res, 200, { ok: true });
      }

      // PRICING UPDATE
      if (pathname === '/api/admin/pricing' && method === 'PUT') {
        const body = await readBody(req);
        if (Array.isArray(body.pricing)) {
          db.pricing = body.pricing;
          saveDb(db);
          return sendJson(res, 200, { ok: true, pricing: db.pricing });
        }
        return sendJson(res, 400, { ok: false, error: 'Invalid pricing array' });
      }

      // BLOG CRUD
      if (pathname === '/api/admin/blog' && method === 'POST') {
        const body = await readBody(req);
        const slug = slugify(body.slug || body.title);
        const post = {
          slug,
          tag: String(body.tag || 'Guides'),
          title: String(body.title || 'Untitled Guide'),
          metaDescription: String(body.metaDescription || body.excerpt || ''),
          readTime: String(body.readTime || '4 min read'),
          date: new Date().toLocaleDateString('en-US', {
            month: 'long',
            day: 'numeric',
            year: 'numeric',
          }),
          author: String(body.author || 'NexaCopier Team'),
          excerpt: String(body.excerpt || ''),
          sections: Array.isArray(body.sections)
            ? body.sections
            : [
                {
                  heading: 'Overview',
                  paragraphs: String(body.content || '')
                    .split('\n\n')
                    .map((p) => p.trim())
                    .filter(Boolean),
                },
              ],
          takeaways: Array.isArray(body.takeaways)
            ? body.takeaways
            : ['100% Cloud-hosted zero-VPS trade copying.'],
        };
        db.blog = [post, ...db.blog.filter((p) => p.slug !== slug)];
        saveDb(db);
        return sendJson(res, 201, { ok: true, post });
      }

      if (pathname.startsWith('/api/admin/blog/') && method === 'DELETE') {
        const slug = decodeURIComponent(pathname.replace('/api/admin/blog/', ''));
        db.blog = db.blog.filter((p) => p.slug !== slug);
        saveDb(db);
        return sendJson(res, 200, { ok: true });
      }

      // INQUIRIES UPDATE / DELETE
      if (pathname.startsWith('/api/admin/inquiries/') && (method === 'PATCH' || method === 'DELETE')) {
        const id = pathname.split('/').pop();
        if (method === 'DELETE') {
          db.inquiries = db.inquiries.filter((i) => i.id !== id);
          saveDb(db);
          return sendJson(res, 200, { ok: true });
        }
        const body = await readBody(req);
        db.inquiries = db.inquiries.map((i) => (i.id === id ? { ...i, ...body } : i));
        saveDb(db);
        return sendJson(res, 200, { ok: true });
      }

      // FAQS UPDATE
      if (pathname === '/api/admin/faqs' && method === 'PUT') {
        const body = await readBody(req);
        if (Array.isArray(body.pricingFaqs)) db.pricingFaqs = body.pricingFaqs;
        if (Array.isArray(body.generalFaqs)) db.generalFaqs = body.generalFaqs;
        saveDb(db);
        return sendJson(res, 200, { ok: true });
      }

      // SETTINGS UPDATE
      if (pathname === '/api/admin/settings' && method === 'PUT') {
        const body = await readBody(req);
        db.settings = { ...db.settings, ...body };
        saveDb(db);
        return sendJson(res, 200, { ok: true, settings: db.settings });
      }
    }

    return sendJson(res, 404, { ok: false, error: 'Endpoint not found' });
  } catch (err) {
    return sendJson(res, 500, { ok: false, error: err?.message || 'Internal server error' });
  }
});

server.listen(PORT, () => {
  console.log(`[NexaCopier Backend] REST API listening on http://localhost:${PORT}`);
});
