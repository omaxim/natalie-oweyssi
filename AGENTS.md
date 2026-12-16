# Pokyny pro Codex (a jiné agenty)

Portfolio Natalie Oweyssi. Statický web: `build.mjs` přečte `web.json` a `projekty/` a vytvoří `dist/`.
Česká verze je na `/`, anglická na `/en/`. Nasazuje GitHub Action po pushnutí do `main`.

Mluv s Natalií česky a jednoduše. Po každé změně spusť `npm run build` a vyřeš chyby. `dist/` nikdy neupravuj ručně ani necommituj.

## Nejčastější úkoly

**Přidat projekt**
1. Vytvoř složku `projekty/<slug>/` (malá písmena bez diakritiky, číslice, pomlčky).
2. Vlož do ní obrázky. Řadí se podle názvu: `01.jpg`, `02.jpg`… Stačí 2400 px na delší straně. Menší velikosti se vytvoří samy.
3. Vytvoř `projekt.json`. Povinný je jen `nazev`:

```json
{
  "nazev": { "cs": "Název", "en": "Title" },
  "uvod": true,
  "poradi": 25,
  "postava": "zralok",
  "barva": "#899e99",
  "pismo": "#252350",
  "role": { "cs": "Scénografie", "en": "Scenography" },
  "rok": "2027",
  "misto": { "cs": "Praha", "en": "Prague" },
  "klient": "…",
  "spoluprace": "…",
  "text": { "cs": ["Odstavec.", "Další."], "en": ["Paragraph.", "Another."] },
  "odkazy": [{ "text": "web.cz", "url": "https://web.cz" }],
  "popisky": { "01.jpg": { "cs": "Popisek", "en": "Caption" } },
  "foto": { "cs": "Foto: Jméno", "en": "Photos: Name" }
}
```

- `uvod: true` = projekt je v harmonice na úvodní stránce. Drž jich tam nejvýš 8, jinak jsou pruhy moc úzké. Bez `uvod` je projekt jen na stránce Projekty.
- `poradi`: menší číslo = dřív.
- `postava`: název souboru z `postavy/` bez `.svg`. Když chybí, použije se první obrázek.
- `barva` je pozadí, `pismo` barva textu na něm. Kontrast textu aspoň 4,5 : 1.
- `stranky: true` = každý obrázek má vlastní stránku a barevné pole s postavou (používá Dobrodruh).
- `mrizka: "obalky"` = čtvercová mřížka pro obálky. `koncept: true` = projekt se nezveřejní.
- Podsložky jsou samostatné části galerie (viz `projekty/jihlava/2026/`). Nadpis a text se píší do `casti` pod názvem podsložky. Řadí se od nejvyššího názvu. Klíč v `popisky` je pak `2026/01.jpg`.

**Přidat obálku do Dobrodruha:** vlož `58-nazev-knihy.jpg` do `projekty/dobrodruh/` a název přidej do `popisky` (povinné). Stránka obálky se vytvoří sama. Aby byla animovaná, ulož postavu jako `postavy/nazev-knihy.svg` a do `obalky` přidej `"58-nazev-knihy.jpg": { "postava": "nazev-knihy", "barva": "#31629c" }`. Bez postavy se ukáže obrázek. Volitelně `pismo` (barva textu) a `kraj` (`vlevo`, `vlevo nahore`, `dole`, `cely`), když je kresba na kraji useknutá.

**Přidat obálku do Obálek:** vlož obrázek do `projekty/obalky/` a název přidej do `popisky`.

**Text O mně, e-mail, Instagram, výstavy:** `web.json`. Prázdný `email` se nezobrazí.

**Náhled při sdílení odkazu** se kreslí sám (`src/sdileni.mjs`): projekt a obálka mají svůj název a postavu, ostatní stránky jméno a postavy ze seznamu `sdileni` ve `web.json`.

**Každý text piš česky i anglicky.** Když angličtina chybí, ukáže se čeština.

## Styl

- Ploché siluety ve 2–3 barvách přímo na jednobarevném pozadí. Žádné stíny, přechody, zaoblené karty ani rámeček ve tvaru D (ten patří jen k obalům CD).
- Písmo celého webu se mění jedním slovem ve `web.json`: `"pismo": "fraunces"`. Další možnosti: `gabarito`, `bricolage`, `dela`, `bigshoulders`. Srovnání: `npm run dev` a http://localhost:4321/pisma/. Titulek v HTML vždy přes `titulek(...)`, ten se stará o efekt otáčení písmen.
- Palety: hotové jsou v `src/palety.json`, výchozí se píše do `web.json`: `"paleta": "bez-ruzove"`. Mění jen barvy projektů, papír, písmo a patičku, ne obálky knih. V liště úplně nahoře je jich vždy tolik, kolik se vejde na šířku (bez posouvání): nejdřív hotové, za nimi vymyšlené podle čísla (`src/generator.mjs`). I vymyšlená může být výchozí: `"paleta": "g3"` je třetí za hotovými. Nový projekt funguje ve všech paletách sám.
- Barvy z jejích obálek: `#252350 #017960 #31629c #b96d9b #005b60 #c58c81 #c184a5 #fed96e #988892 #899e99 #f08a24 #a05a29 #377a2f #b3182d`, světlá `#ded6d3`.

## Postavy a pohyb

- `postavy/*.svg`: každá obálka Dobrodruha má svou (podle názvu knihy). Další: vzducholod, chobotnice, vlastovky, lodky, vlk, balon, zralok, ovce, panter, sopka, lampiony, povalec, grebovka, zatlanka, plzenska.
- Nová postava: SVG s `viewBox`, vše uvnitř `<g class="vse">`, pohyblivé části jako samostatné `<g class="…" style="transform-origin:Xpx Ypx">`. Bez pevné `width`/`height`, skriptů a rastrů, ideálně do 80 kB. Hotové pohyby stačí použít jako třídu: `kyv`, `mav`, `kolo`, `kridlo`, `trepot`, `kour`, `plamen`, `celist`, `ucho`, `mrk`; celek: `vse dych`, `vse houp`, `vse plav`, `vse cval`. Nový pohyb dopiš do `src/postavy.css`.
- Animuj jen `transform` a `opacity`, plynule (`ease-in-out infinite alternate`, kola `linear`), nepoužívej `steps()`. Posuny piš v procentech, ne v px. `src/vrstvy.mjs` dělá z každé `<g class>` vlastní vrstvu, kterou hýbe grafická karta; umí jen `<g>` a `<path>`. `src/web.js` zastaví vše, co není vidět. Respektuj `prefers-reduced-motion`.
- Logo: `logo()` v `src/pismo.mjs`, pohyby v `src/logo.css`, pořadí v `src/web.js`. O je v klidu obyčejné písmeno bez tečky; občas se překulí na bok a jeho otvor se stane okem (třída `l-oko`). Třídy loga začínají na `l-`, aby se nepotkaly s třídami postav.
- Laser z oka spouští: návrat úplně nahoru (vždy), ťuknutí do prázdna, třesení myší, 6 s nehybná myš.
- Harmonika: pruhy leží přes sebe a jen se posouvají (`transform`). Neanimuj šířku, výšku ani `flex`.
- Patička: `src/leith-mark.js` je kopie značky Leith Research, neupravuj ji.

## Pozor

- Neuváděj jako práci Natalie nic, co nepotvrdila. U cizích fotek uveď autora.
- `originaly/` a `research/` nejsou v gitu. Nemaž je.
- Náhled: `npm run dev`, pak http://localhost:4321
