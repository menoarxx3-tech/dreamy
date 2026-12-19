const path = require('path');
const crypto = require('crypto');
const express = require('express');
const multer = require('multer');
const store = require('../lib/store');
const router = express.Router();

const ADMIN_USER = process.env.ADMIN_USER || 'admin';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'dreamy2026';

/* ---------- Ngarkimi i fotove ---------- */
const upload = multer({
  storage: multer.diskStorage({
    destination: path.join(__dirname, '..', 'public', 'uploads'),
    filename: (req, file, cb) => {
      const ext = (path.extname(file.originalname) || '.jpg').toLowerCase().replace(/[^.a-z0-9]/g, '');
      cb(null, `${Date.now()}-${crypto.randomBytes(4).toString('hex')}${ext}`);
    }
  }),
  limits: { fileSize: 6 * 1024 * 1024, files: 8 },
  fileFilter: (req, file, cb) => {
    const ok = /^image\/(jpeg|png|webp|gif|avif)$/.test(file.mimetype);
    cb(ok ? null : new Error('Lejohen vetëm foto JPG, PNG, WEBP, GIF ose AVIF.'), ok);
  }
});

/* ---------- Ndihmës ---------- */
const flash = (req, type, text) => { req.session.flash = { type, text }; };
const back = (req, fallback = '/admin') => req.get('Referer') || fallback;

function safeEqual(a, b) {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

function requireAdmin(req, res, next) {
  if (req.session.isAdmin) return next();
  res.redirect('/admin/hyr');
}

function checkCsrf(req, res, next) {
  if (req.body && req.body._csrf && safeEqual(req.body._csrf, req.session.csrf)) return next();
  // nëse u ngarkuan foto me kërkesë të pavlefshme, fshiji
  if (req.files) store.removeFiles(req.files.map((f) => '/uploads/' + f.filename));
  flash(req, 'error', 'Sesioni skadoi. Provo përsëri.');
  res.redirect(back(req));
}

// Kufizim i thjeshtë i provave të hyrjes
const attempts = new Map();
function tooMany(ip) {
  const now = Date.now();
  const a = (attempts.get(ip) || []).filter((t) => now - t < 15 * 60 * 1000);
  attempts.set(ip, a);
  return a.length >= 8;
}

/* ---------- Hyrja ---------- */
router.get('/hyr', (req, res) => {
  if (req.session.isAdmin) return res.redirect('/admin');
  res.render('admin/login', { title: 'Hyrje për adminin', error: null });
});

router.post('/hyr', checkCsrf, (req, res) => {
  if (tooMany(req.ip)) {
    return res.status(429).render('admin/login', { title: 'Hyrje për adminin', error: 'Shumë prova. Provo pas 15 minutash.' });
  }
  const { username, password } = req.body;
  if (safeEqual(username || '', ADMIN_USER) && safeEqual(password || '', ADMIN_PASSWORD)) {
    attempts.delete(req.ip);
    return req.session.regenerate(() => {
      req.session.isAdmin = true;
      req.session.csrf = crypto.randomBytes(24).toString('hex');
      res.redirect('/admin');
    });
  }
  attempts.get(req.ip).push(Date.now());
  res.status(401).render('admin/login', { title: 'Hyrje për adminin', error: 'Emri ose fjalëkalimi është gabim.' });
});

router.post('/dil', checkCsrf, (req, res) => {
  req.session.destroy(() => res.redirect('/admin/hyr'));
});

router.use(requireAdmin);

/* ---------- Paneli ---------- */
router.get('/', (req, res) => {
  const db = store.read();
  const tab = ['produktet', 'kategorite', 'mesazhet', 'cilesimet'].includes(req.query.tab) ? req.query.tab : 'produktet';
  const q = String(req.query.q || '').toLowerCase();
  const catFilter = String(req.query.kategoria || '');
  let products = db.products.map((p) => ({ ...p, category: db.categories.find((c) => c.id === p.categoryId) }));
  if (q) products = products.filter((p) => p.name.toLowerCase().includes(q));
  if (catFilter) products = products.filter((p) => p.categoryId === catFilter);
  const messages = store.messages();
  res.render('admin/dashboard', {
    title: 'Paneli',
    tab, products, q: req.query.q || '', catFilter,
    categories: db.categories.map((c) => ({ ...c, count: db.products.filter((p) => p.categoryId === c.id).length })),
    messages,
    stats: {
      products: db.products.length,
      categories: db.categories.length,
      featured: db.products.filter((p) => p.featured).length,
      unread: messages.filter((m) => !m.read).length
    }
  });
});

/* Produktet */
router.get('/produkt/i-ri', (req, res) => {
  const db = store.read();
  if (!db.categories.length) {
    flash(req, 'error', 'Krijo së pari një kategori.');
    return res.redirect('/admin?tab=kategorite');
  }
  res.render('admin/product-form', { title: 'Produkt i ri', product: { inStock: true, categoryId: req.query.kategoria || '' }, categories: db.categories });
});

router.post('/produkt/i-ri', upload.array('images', 8), checkCsrf, (req, res) => {
  const files = (req.files || []).map((f) => '/uploads/' + f.filename);
  try {
    store.upsertProduct(req.body, files);
    flash(req, 'success', `“${req.body.name}” u shtua në katalog.`);
    res.redirect('/admin');
  } catch (e) {
    store.removeFiles(files);
    flash(req, 'error', e.message);
    res.redirect(back(req));
  }
});

router.get('/produkt/:id', (req, res, next) => {
  const db = store.read();
  const product = db.products.find((p) => p.id === req.params.id);
  if (!product) return next();
  res.render('admin/product-form', { title: 'Ndrysho produktin', product, categories: db.categories });
});

router.post('/produkt/:id', upload.array('images', 8), checkCsrf, (req, res) => {
  const files = (req.files || []).map((f) => '/uploads/' + f.filename);
  try {
    store.upsertProduct(req.body, files, req.params.id);
    flash(req, 'success', 'Ndryshimet u ruajtën.');
    res.redirect('/admin');
  } catch (e) {
    store.removeFiles(files);
    flash(req, 'error', e.message);
    res.redirect(back(req));
  }
});

router.post('/produkt/:id/fshi', checkCsrf, (req, res) => {
  store.deleteProduct(req.params.id);
  flash(req, 'success', 'Produkti u fshi.');
  res.redirect('/admin');
});

router.post('/produkt/:id/vecanto', checkCsrf, (req, res) => {
  const db = store.read();
  const p = db.products.find((x) => x.id === req.params.id);
  if (p) { p.featured = !p.featured; store.save(db); }
  res.redirect(back(req));
});

/* Kategoritë */
router.post('/kategori', checkCsrf, (req, res) => {
  try {
    store.upsertCategory(req.body, req.body.id || null);
    flash(req, 'success', req.body.id ? 'Kategoria u përditësua.' : `Kategoria “${req.body.name}” u krijua.`);
  } catch (e) { flash(req, 'error', e.message); }
  res.redirect('/admin?tab=kategorite');
});

router.post('/kategori/:id/fshi', checkCsrf, (req, res) => {
  try { store.deleteCategory(req.params.id); flash(req, 'success', 'Kategoria u fshi.'); }
  catch (e) { flash(req, 'error', e.message); }
  res.redirect('/admin?tab=kategorite');
});

/* Mesazhet */
router.post('/mesazh/:id/lexuar', checkCsrf, (req, res) => {
  store.markMessage(req.params.id, req.body.read !== '0');
  res.redirect('/admin?tab=mesazhet');
});
router.post('/mesazh/:id/fshi', checkCsrf, (req, res) => {
  store.deleteMessage(req.params.id);
  flash(req, 'success', 'Mesazhi u fshi.');
  res.redirect('/admin?tab=mesazhet');
});

/* Cilësimet */
router.post('/cilesimet', checkCsrf, (req, res) => {
  store.updateSettings(req.body);
  flash(req, 'success', 'Të dhënat e biznesit u ruajtën.');
  res.redirect('/admin?tab=cilesimet');
});

module.exports = router;
