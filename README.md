# Dreamy Decor

Faqe për biznesin e dekorit **Dreamy Decor**: skenë 3D në ballinë, katalog me kategori, faqe produkti, kontakt dhe panel admini, pa databazë.

- **Node.js + Express** (server)
- **EJS** (pamjet), **CSS** dhe **JS** në skedarë të jashtëm (`public/css`, `public/js`)
- **Three.js** për skenën 3D (shërbehet lokalisht nga `node_modules`, pa CDN)
- **Pa databazë**: të dhënat ruhen në `data/db.json`, mesazhet në `data/messages.json`, fotot në `public/uploads`

## Nisja

```bash
npm install
npm start
```

Hap `http://localhost:3000`. Për zhvillim me rinisje automatike: `npm run dev`.

## Paneli i adminit

Shko te `http://localhost:3000/admin`.

| Variabla | Parazgjedhja | Përshkrimi |
|---|---|---|
| `ADMIN_USER` | `sssadminosss` | Përdoruesi i adminit |
| `ADMIN_PASSWORD` | `sssdreamy2026sss` | **Ndryshoje patjetër para publikimit** |
| `SESSION_SECRET` | (vlerë testi) | Një tekst i gjatë e i rastësishëm |
| `PORT` | `3000` | Porti i serverit |

Shembull:

```bash
ADMIN_PASSWORD="fjalekalimi-yt" SESSION_SECRET="nje-tekst-i-gjate-rastesor" npm start
```

Nga paneli mund të:

- shtosh, ndryshosh dhe fshish **produkte** (me deri në 8 foto secili, tërhiq e lësho)
- krijosh dhe renditësh **kategori** me ngjyrën e tyre
- shënosh produktet që shfaqen në **ballinë** (ylli ★)
- lexosh **mesazhet** nga formulari i kontaktit
- ndryshosh **të dhënat e biznesit**: telefoni, WhatsApp, email, adresa, orari, rrjetet sociale

Gjithçka që shton shfaqet menjëherë në faqe.

## Struktura

```
server.js            serveri Express
lib/store.js         ruajtja në JSON (shkrim atomik)
routes/public.js     ballina, katalogu, produkti, rreth nesh, kontakt
routes/admin.js      hyrja, paneli, ngarkimi i fotove
views/               pamjet EJS (partials/, admin/)
public/css/          style.css, admin.css, fonts.css
public/js/           main.js, hero3d.js (skena 3D), admin.js
public/img/seed/     ilustrimet e produkteve shembull
data/db.json         kategoritë, produktet, cilësimet
data/db.seed.json    kopje e të dhënave fillestare
```

Për t'u kthyer te të dhënat fillestare: `cp data/db.seed.json data/db.json`.

## Kujdes kur e publikon

Meqë nuk ka databazë, `data/` dhe `public/uploads/` duhet të ruhen në disk. Përdor një host me disk të përhershëm (VPS, Railway ose Render me *persistent disk*, etj.). Në hoste "serverless" si Vercel ndryshimet nga paneli humbasin.

Bëj kopje rezervë të `data/` dhe `public/uploads/` herë pas here.
