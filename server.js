const path = require('path');
const crypto = require('crypto');
const express = require('express');
const session = require('express-session');
const store = require('./lib/store');

const app = express();
const PORT = process.env.PORT || 3000;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.disable('x-powered-by');

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public'), { maxAge: '1d' }));
// Three.js shërbehet lokalisht nga node_modules (pa CDN)
app.use('/vendor/three', express.static(path.join(__dirname, 'node_modules/three/build'), { maxAge: '7d' }));
app.use('/vendor/three-addons', express.static(path.join(__dirname, 'node_modules/three/examples/jsm'), { maxAge: '7d' }));

app.use(session({
  name: 'dd.sid',
  secret: process.env.SESSION_SECRET || 'ndrysho-kete-sekret-ne-prodhim',
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax', maxAge: 1000 * 60 * 60 * 8 }
}));

// Token CSRF për çdo sesion + variabla globale për pamjet
app.use((req, res, next) => {
  if (!req.session.csrf) req.session.csrf = crypto.randomBytes(24).toString('hex');
  const db = store.read();
  res.locals.csrf = req.session.csrf;
  res.locals.settings = db.settings;
  res.locals.navCategories = db.categories;
  res.locals.path = req.path;
  res.locals.isAdmin = !!req.session.isAdmin;
  res.locals.flash = req.session.flash || null;
  delete req.session.flash;
  res.locals.money = (n) => new Intl.NumberFormat('sq-AL', { style: 'currency', currency: 'EUR' }).format(Number(n) || 0);
  next();
});

app.use('/', require('./routes/public'));
app.use('/admin', require('./routes/admin'));

app.use((req, res) => res.status(404).render('404', { title: 'Faqja nuk u gjet' }));

app.use((err, req, res, next) => {
  console.error(err);
  if (req.path.startsWith('/admin')) {
    req.session.flash = { type: 'error', text: err.message || 'Diçka shkoi keq.' };
    return res.redirect(req.get('Referer') || '/admin');
  }
  res.status(500).render('404', { title: 'Gabim në server' });
});

app.listen(PORT, () => console.log(`Dreamy Decor po punon në http://localhost:${PORT}`));
