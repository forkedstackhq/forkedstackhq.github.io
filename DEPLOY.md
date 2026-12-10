# Nasazení Bridge webu na `https://forkedstack.github.io` (`0 USD`)

Celý rozcestník leží ve složce `site/` – nepotřebuje žádný build server, databázi ani placený hosting.

## 1. Spuštění na GitHub Pages (2 minuty)

1. Na svém novém GitHub účtu **`forkedstack`** klikni na **New repository**.
2. Pojmenuj repozitář přesně **`forkedstack.github.io`** (nastav **Public**).
3. Nahraj do něj obsah složky `site/` (`index.html`, `styles.css`, `catalog.js`, `favicon.svg`, `.nojekyll` a složku `fonts/`):
   ```powershell
   cd c:\Users\hrabo\Desktop\SMMM\site
   git init
   git add .
   git commit -m "Launch ForkedStack directory"
   git branch -M main
   git remote add origin https://github.com/forkedstack/forkedstack.github.io.git
   git push -u origin main
   ```
4. Za ~30 sekund běží web na **`https://forkedstack.github.io`**.

## 2. Jak používat chytré odkazy v ManyChatu a na YouTube

- **Obecný odkaz do Bia (IG, YT, TikTok, FB):** `https://forkedstack.github.io`
- **Přímý odkaz do ManyChat DM pro konkrétní video:**
  - Pro Post `#001`: `https://forkedstack.github.io/?ep=001` *(automaticky vyfiltruje přesně 3 nástroje z 1. videa a nabídne tlačítko pro zobrazení všech 15)*
  - Pro Post `#002`: `https://forkedstack.github.io/?ep=002`

## 3. Kam vložit své Affiliate odkazy

Otevři **`site/catalog.js`** – hned nahoře na řádcích `6–28` je blok `window.FORKEDSTACK_PARTNERS`.  
Jakmile se zaregistruješ do affiliate programů (**Hostinger**, **DigitalOcean**, **n8n / PartnerStack**, **Proton**), přepíš tam jen `url:` na svůj partnerský link a pushni změnu na GitHub.
