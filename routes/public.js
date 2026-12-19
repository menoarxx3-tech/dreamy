const express = require('express');
const store = require('../lib/store');
const router = express.Router();

const withCategory = (db) => (p) => ({ ...p, category: db.categories.find((c) => c.id === p.categoryId) || null });

router.get('/', (req, res) => {
  const db = store.read();
  const map = withCategory(db);
  // të veçantat së pari, pastaj të rejat, në rreshta të plotë me 4
  const ordered = [...db.products.filter((p) => p.featured), ...db.products.filter((p) => !p.featured)];
  const take = ordered.length >= 8 ? 8 : ordered.length >= 4 ? 4 : ordered.length;
  const featured = ordered.slice(0, take).map(map);
  const categories = db.categories.map((c) => ({
    ...c,
    count: db.products.filter((p) => p.categoryId === c.id).length,
    cover: (db.products.find((p) => p.categoryId === c.id && p.images && p.images[0]) || {}).images?.[0] || null
  }));
  res.render('index', { title: null, featured, categories });
});

router.get('/katalogu', (req, res) => {
  const db = store.read();
  const q = String(req.query.q || '').trim().toLowerCase();
  const cat = String(req.query.kategoria || '');
  const sort = String(req.query.rendit || 'te-rejat');
  const active = db.categories.find((c) => c.slug === cat) || null;

  let list = db.products.map(withCategory(db));
  if (active) list = list.filter((p) => p.categoryId === active.id);
  if (q) list = list.filter((p) => [p.name, p.description, p.material, p.category?.name].join(' ').toLowerCase().includes(q));
  if (sort === 'cmimi-ulet') list.sort((a, b) => a.price - b.price);
  if (sort === 'cmimi-larte') list.sort((a, b) => b.price - a.price);
  if (sort === 'emri') list.sort((a, b) => a.name.localeCompare(b.name, 'sq'));

  const counts = Object.fromEntries(db.categories.map((c) => [c.id, db.products.filter((p) => p.categoryId === c.id).length]));
  res.render('catalog', {
    title: active ? active.name : 'Katalogu',
    products: list, categories: db.categories, active, q: req.query.q || '', sort, counts, total: db.products.length
  });
});

router.get('/produkt/:slug', (req, res, next) => {
  const db = store.read();
  const p = db.products.find((x) => x.slug === req.params.slug);
  if (!p) return next();
  const product = withCategory(db)(p);
  const related = db.products
    .filter((x) => x.categoryId === p.categoryId && x.id !== p.id)
    .slice(0, 4).map(withCategory(db));
  res.render('product', { title: p.name, product, related });
});

router.get('/rreth-nesh', (req, res) => res.render('about', { title: 'Rreth nesh' }));

router.get('/kontakt', (req, res) => {
  res.render('contact', { title: 'Kontakt', sent: req.query.derguar === '1', error: null, form: {}, product: req.query.produkt || '' });
});

router.post('/kontakt', (req, res) => {
  const form = {
    name: String(req.body.name || '').trim().slice(0, 120),
    contact: String(req.body.contact || '').trim().slice(0, 160),
    subject: String(req.body.subject || '').trim().slice(0, 160),
    message: String(req.body.message || '').trim().slice(0, 3000)
  };
  // Fushë "honeypot" kundër robotëve
  if (req.body.website) return res.redirect('/kontakt?derguar=1');
  if (!form.name || !form.contact || !form.message) {
    return res.status(400).render('contact', {
      title: 'Kontakt', sent: false, form, product: '',
      error: 'Plotëso emrin, emailin ose telefonin dhe mesazhin.'
    });
  }
  store.addMessage(form);
  res.redirect('/kontakt?derguar=1');
});

module.exports = router;
