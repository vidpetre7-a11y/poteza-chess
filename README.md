# ♟️ Poteza — vsak dan boljša igra

**[Odpri aplikacijo Poteza →](https://vidpetre7-a11y.github.io/poteza-chess/)**

Interaktivna aplikacija v slovenščini za učenje **francoske** in **Caro-Kann obrambe**. Kratke lekcije, igra na šahovnici, kvizi in ponavljanje v duhu vsakodnevnega učenja.

## Kaj je vključeno

- **42 vodenih lekcij** v 12 poglavjih: 22 francoskih in 20 Caro-Kann.
- **322 poimenovanih linij** iz zbirke Lichess (212 francoskih, 110 Caro-Kann), tudi stranske linije, gambiti in različni vrstni redi potez.
- Tri učne stopnje: spoznaj zaporedje z razlago, odigraj ga iz spomina, preveri razumevanje s kvizom.
- Legalne poteze preverja **chess.js 1.4.0**, vključno s šahom, rokado in jemanjem en passant.
- Vadba z belimi, črnimi ali obema stranema; klik ali povleci in spusti; obračanje šahovnice.
- XP, dnevni cilji, dnevni niz, dosežki in razporejeno ponavljanje.
- Ponovitev napak, priljubljene linije, iskanje po imenu, potezah in ECO, izvoz PGN.
- Raziskovalna šahovnica z dovoljenimi potezami in nadaljevanji iz zbirke.
- Prilagojeno telefonu, tipkovnična navigacija, lokalno shranjevanje, izvoz/uvoz napredka in predpomnjenje za uporabo brez povezave.

Zbirka vsebuje vse linije obeh obramb, poimenovane v uporabljenem posnetku Lichess, **ne vseh možnih nadaljevanj**. Poimenovana linija ni nujno priporočena ali najboljša. Ni vgrajenega računalniškega ocenjevanja pozicij ali igranja proti AI. Vsaka vodena lekcija ima lastno razlago načrta in kviz; knjižnica je namenjena preigravanju in pomnjenju zaporedij.

## Lokalni zagon

Potrebuješ Node.js 20+ (za razvoj) ali samo poljuben statični spletni strežnik (za uporabo že pripravljenih datotek).

```sh
npm ci
npm run build
npm test
python3 -m http.server 8080 --directory dist
```

Odpri `http://localhost:8080`. Datoteke ne odpiraj neposredno z `file://`, ker aplikacija uporablja module in lokalne podatke JSON.

## GitHub Pages

Aplikacija je objavljena na **[https://vidpetre7-a11y.github.io/poteza-chess/](https://vidpetre7-a11y.github.io/poteza-chess/)**. GitHub Pages je nastavljen na **Deploy from a branch**, vejo **main** in mapo **/docs**. Mapa `docs/` je kopija preverjene izdaje iz `dist/`. Po spremembah izvedi `npm run build`, `npm test` in `npm run release`, nato shrani spremembe obeh map.

Aplikacija uporablja relativne poti, zato deluje tudi pod potjo repozitorija. Ob spremembah predpomnjenih datotek zvišaj različico predpomnilnika v `dist/sw.js`.

## Podatki in zasebnost

Vsi učni podatki so vključeni v repozitorij. Uporaba ne potrebuje prijave, API-ključa ali zunanjega strežnika. Napredek ostane v `localStorage` tega brskalnika; ne sinhronizira se samodejno med napravami. Izvoz in uvoz JSON omogočata ročni prenos. Brisanje podatkov brskalnika odstrani tudi napredek. Dnevni niz uporablja lokalni datum uporabnikove naprave.

Čista ponovitev podaljša interval (1 dan, nato vsaj 3 dni, zatem približno ×2,2 do največ 60 dni). Napake ali namigi interval vrnejo na en dan. Natančnost vključuje pravilne/nepravilne odgovore pri pomnjenju in kvizu; namigi preprečijo bonus za čisto vajo.

## Struktura

- `dist/app.js` — vmesnik, učni potek, šahovnica in raziskovalnik.
- `dist/curriculum.js` — slovenske vodene lekcije, načrti in kvizi.
- `dist/core.js` — shranjevanje, preverjanje uvoza, XP, ponavljanje in dnevni niz.
- `dist/pieces.js`, `dist/style.css` — lastne vektorske figure, ikone in odzivna podoba.
- `data/b.tsv`, `data/c.tsv` — filtrirani izvorni posnetek Lichess.
- `scripts/build.mjs` — preveri poteze in izdela lokalno zbirko.
- `scripts/test.mjs` — testi zakonitosti vseh linij, obeh strani, napredka in predpomnjenja.
- `docs/` — pripravljena izdaja za GitHub Pages.

## Viri in licence

- Otvoritve: [lichess-org/chess-openings](https://github.com/lichess-org/chess-openings), **CC0-1.0**, posnetek 1. 12. 2026. Namen zbirke je poimenovanje otvoritvenih pozicij; vsebuje tudi transpozicije in stranske linije.
- Šahovska pravila: [jhlywa/chess.js](https://github.com/jhlywa/chess.js), **BSD-2-Clause**, različica 1.4.0. Licenca je v `dist/vendor/chess.LICENSE.txt`.
- Koda, slovenske razlage in originalna SVG podoba aplikacije: MIT, glej `LICENSE`.
- Samostojen projekt; ni povezan z Duolingom ali Lichess.

## Preverjanje

`npm test` preveri vseh 364 vključenih zaporedij (42 lekcij + 322 linij), odigravanje z belimi/črnimi/obema stranema, razporejeno ponavljanje, XP, dnevne nize, uvoz podatkov in lokalne datoteke za uporabo brez povezave. Ročno je preverjen celoten učni potek, vključno z napačno potezo, kvizom, shranjevanjem, iskanjem, raziskovanjem in prikazom pri širini 390 px.
