// Ruajtje e thjeshtë në skedarë JSON — pa databazë.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = path.join(__dirname, '..', 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const MSG_FILE = path.join(DATA_DIR, 'messages.json');

let cache = null;

function readJSON(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); }
  catch { return fallback; }
}

// Shkrim atomik: shkruaj në skedar të përkohshëm, pastaj riemërto
function writeJSON(file, data) {
  const tmp = file + '.' + process.pid + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
  fs.renameSync(tmp, file);
}

function read() {
  if (!cache) cache = readJSON(DB_FILE, { settings: {}, categories: [], products: [] });
  return cache;
}

function save(db) {
  cache = db;
  writeJSON(DB_FILE, db);
}

const id = () => crypto.randomBytes(6).toString('hex');

function slugify(str) {
  const map = { 'ë': 'e', 'Ë': 'e', 'ç': 'c', 'Ç': 'c' };
  return String(str)
    .replace(/[ëËçÇ]/g, (c) => map[c])
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || id();
}

function uniqueSlug(list, base, exceptId) {
  let slug = slugify(base);
  let n = 2;
  const taken = (s) => list.some((x) => x.slug === s && x.id !== exceptId);
  const root = slug;
  while (taken(slug)) slug = `${root}-${n++}`;
  return slug;
}

/* ---------- Kategoritë ---------- */
function upsertCategory(data, existingId) {
  const db = read();
  const fields = {
    name: String(data.name || '').trim(),
    tagline: String(data.tagline || '').trim(),
    color: /^#[0-9a-f]{6}$/i.test(data.color) ? data.color : '#b8aef0',
    order: Number(data.order) || 0
  };
  if (!fields.name) throw new Error('Emri i kategorisë është i detyrueshëm.');
  if (existingId) {
    const cat = db.categories.find((c) => c.id === existingId);
    if (!cat) throw new Error('Kategoria nuk ekziston.');
    Object.assign(cat, fields, { slug: uniqueSlug(db.categories, fields.name, cat.id) });
  } else {
    db.categories.push({ id: id(), slug: uniqueSlug(db.categories, fields.name), ...fields });
  }
  db.categories.sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
  save(db);
}

function deleteCategory(catId) {
  const db = read();
  if (db.products.some((p) => p.categoryId === catId)) {
    throw new Error('Kjo kategori ka produkte. Zhvendosi ose fshiji ato së pari.');
  }
  db.categories = db.categories.filter((c) => c.id !== catId);
  save(db);
}

/* ---------- Produktet ---------- */
function upsertProduct(data, images, existingId) {
  const db = read();
  const fields = {
    name: String(data.name || '').trim(),
    categoryId: String(data.categoryId || ''),
    price: Math.max(0, Number(data.price) || 0),
    oldPrice: data.oldPrice ? Math.max(0, Number(data.oldPrice)) : null,
    description: String(data.description || '').trim(),
    material: String(data.material || '').trim(),
    dimensions: String(data.dimensions || '').trim(),
    featured: data.featured === 'on' || data.featured === true,
    inStock: data.inStock === 'on' || data.inStock === true
  };
  if (!fields.name) throw new Error('Emri i produktit është i detyrueshëm.');
  if (!db.categories.some((c) => c.id === fields.categoryId)) throw new Error('Zgjidh një kategori.');

  if (existingId) {
    const p = db.products.find((x) => x.id === existingId);
    if (!p) throw new Error('Produkti nuk ekziston.');
    let kept = Array.isArray(p.images) ? p.images : [];
    const remove = [].concat(data.removeImages || []);
    kept = kept.filter((img) => !remove.includes(img));
    removeFiles(remove);
    Object.assign(p, fields, {
      slug: uniqueSlug(db.products, fields.name, p.id),
      images: [...kept, ...images],
      updatedAt: new Date().toISOString()
    });
  } else {
    db.products.unshift({
      id: id(),
      slug: uniqueSlug(db.products, fields.name),
      ...fields,
      images,
      createdAt: new Date().toISOString()
    });
  }
  save(db);
}

function removeFiles(list) {
  for (const img of list) {
    if (typeof img === 'string' && img.startsWith('/uploads/')) {
      const file = path.join(__dirname, '..', 'public', img);
      fs.promises.unlink(file).catch(() => {});
    }
  }
}

function deleteProduct(prodId) {
  const db = read();
  const p = db.products.find((x) => x.id === prodId);
  if (p) removeFiles(p.images || []);
  db.products = db.products.filter((x) => x.id !== prodId);
  save(db);
}

function updateSettings(data) {
  const db = read();
  const keys = ['brand', 'phone', 'whatsapp', 'email', 'address', 'hours', 'instagram', 'facebook', 'tiktok'];
  for (const k of keys) if (k in data) db.settings[k] = String(data[k]).trim();
  save(db);
}

/* ---------- Mesazhet e kontaktit ---------- */
function messages() { return readJSON(MSG_FILE, []); }
function addMessage(m) {
  const list = messages();
  list.unshift({ id: id(), ...m, read: false, createdAt: new Date().toISOString() });
  writeJSON(MSG_FILE, list.slice(0, 500));
}
function markMessage(msgId, read) {
  const list = messages();
  const m = list.find((x) => x.id === msgId);
  if (m) m.read = read;
  writeJSON(MSG_FILE, list);
}
function deleteMessage(msgId) {
  writeJSON(MSG_FILE, messages().filter((x) => x.id !== msgId));
}

module.exports = {
  read, save, upsertCategory, deleteCategory, upsertProduct, deleteProduct,
  updateSettings, messages, addMessage, markMessage, deleteMessage, removeFiles
};
