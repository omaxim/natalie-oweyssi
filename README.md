# Portfolio Natalie Oweyssi

## Jak web upravit

Nejjednodušší je říct to Codexu, třeba: *„Přidej projekt Bar Hvězda, fotky jsou v téhle složce, na úvodní stránku."* Pravidla má v [AGENTS.md](AGENTS.md).

Ručně to jde taky, přímo na github.com:

| Co | Kde |
|---|---|
| Text O mně, e-mail, Instagram, výstavy | `web.json` |
| Texty a barva projektu | `projekty/<projekt>/projekt.json` |
| Obrázky projektu | `projekty/<projekt>/`, řadí se podle názvu |
| Kreslené postavy | `postavy/` |

Po uložení do větve `main` se web sám znovu postaví, trvá to pár minut. Průběh je v záložce **Actions**.

## První spuštění na GitHubu

1. Založit repozitář a nahrát do něj tuhle složku (větev `main`).
2. **Settings → Pages → Source: GitHub Actions**.
3. V záložce **Actions** spustit „Zveřejnit web", pokud se nespustil sám.

Když se repozitář jmenuje `<uživatel>.github.io`, web bude na `https://<uživatel>.github.io/`. Jinak na `https://<uživatel>.github.io/<repozitář>/`. Vlastní doména se nastaví taky v Settings → Pages.

## Náhled v počítači

Potřebuje [Node.js](https://nodejs.org) 20 nebo novější.

```bash
npm install
npm run dev
```

Pak otevřít http://localhost:4321. Změny se samy přestaví, stačí obnovit stránku.

## Písma

Fraunces a Alegreya Sans (na výběr ještě Gabarito, Bricolage Grotesque, Dela Gothic One, Big Shoulders Display), vše pod licencí SIL Open Font License (`src/fonts/`).
