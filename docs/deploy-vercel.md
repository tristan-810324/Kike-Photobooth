# Pag-deploy ng Kike Photobooth sa Vercel at Neon

Ginagabayan ka ng dokumentong ito mula sa pag-setup ng database hanggang sa tumatakbong website.

```
Browser ──► Frontend (Vercel, kike-photobooth)
              │  /api/* ay ipinapasa (rewrite) sa backend
              ▼
           Backend (Vercel, kike-photobooth-api)  ──► Neon (PostgreSQL)
```

Dalawang Vercel project ang gagawin natin, isa para sa backend at isa para sa frontend. Pareho silang galing sa iisang GitHub repo (`tristan-810324/Kike-Photobooth`, branch `main`).

> **Mahalaga:** Nagde-deploy ang Vercel mula sa GitHub, hindi mula sa computer mo. Siguraduhing na-push na ang pinakabagong code bago mag-deploy. Ang `.env`, `.env.local`, at `dist` ay hindi kasama sa GitHub, kaya ilalagay ang mga value nito sa Vercel mismo.

---

## Bago ka magsimula

Kailangan mo ang mga ito:

- Account sa **GitHub** (nandoon na ang repo)
- Account sa **Vercel** (naka-login gamit ang GitHub)
- Account sa **Neon** (console.neon.tech)
- Account sa **Google Cloud Console** (may OAuth Client ID na na-setup na)
- Naka-push na ang code sa `main`. Commit `9956d5e` o mas bago.

---

## Hakbang 1: Gumawa ng database sa Neon

1. Pumunta sa **console.neon.tech** at mag-create ng bagong **Project**. Pangalan: `kike-photobooth`.
2. Pagkatapos gumawa, makikita mo ang **Connection string**. Piliin ang **Pooled connection**.
3. Kopyahin ang string. Ganito ang itsura:
   ```
   postgresql://USER:PASSWORD@ep-xxxx-pooler.region.aws.neon.tech/neondb?sslmode=require
   ```
   Siguraduhing nasa dulo ang `?sslmode=require`. Kung wala, idagdag mo.
4. Itabi ang string na ito. Gagamitin mo ito sa Hakbang 3 at Hakbang 4.

**Bakit pooled?** Maraming maliit na instance ng backend ang tumatakbo sa Vercel. Pinapanatili ng pooled connection na hindi maubos ang connection limit ng Neon.

---

## Hakbang 2: Gumawa ng mga secret na value

Dalawang random na string ang kailangan. Patakbuhin ang command na ito sa terminal (isang beses bawat secret):

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

- Ang output ay para sa **`SESSION_SECRET`** (kailangan ng 32 characters o higit pa).
- Patakbuhin ulit ang command para sa **`CRON_SECRET`**.

Itabi ang dalawang value. Huwag i-commit sa GitHub.

> **Tandaan:** Kung papalitan mo ang `SESSION_SECRET`, mapapalabas ang lahat ng naka-sign in at kailangan nilang mag-sign in ulit.

---

## Hakbang 3: I-deploy ang backend

1. Sa Vercel, i-click ang **Add New > Project**.
2. Piliin ang repo na **Kike-Photobooth** at i-click ang **Import**.
3. Sa screen ng import, hanapin ang card na **backend (Express, /api)** at i-click ang **Import single project**.
   > Huwag gamitin ang "Services" preset. Mas simple at mas maaasahan ang dalawang magkahiwalay na project.
4. Ayusin ang mga field:

   | Field | Dapat na value |
   |---|---|
   | Project Name | `kike-photobooth-api` |
   | Root Directory | `backend` |
   | Application Preset | Express (o hayaan ang default) |

5. Buksan ang **Environment Variables** at idagdag ang mga ito (Name at Value):

   | Name | Value | Kailangan? |
   |---|---|---|
   | `DATABASE_URL` | Connection string mula sa Hakbang 1 | Oo |
   | `SESSION_SECRET` | Ang unang secret mula sa Hakbang 2 | Oo |
   | `GOOGLE_CLIENT_ID` | Ang Client ID ng Google OAuth mo (kapareho ng nasa `backend/.env`) | Oo |
   | `NODE_ENV` | `production` | Oo |
   | `CRON_SECRET` | Ang pangalawang secret mula sa Hakbang 2 | Oo |
   | `SMTP_HOST` | Host ng email (hal. `smtp.gmail.com`) | Opsyonal |
   | `SMTP_PORT` | `587` | Opsyonal |
   | `SMTP_USER` | Gmail address mo | Opsyonal |
   | `SMTP_PASS` | App password ng Gmail (hindi ang normal na password) | Opsyonal |
   | `ADMIN_ALLOWED_IPS` | IP address mo, hiwalay ng comma | Opsyonal |

   > Huwag ilagay ang `PORT` o `TRUST_PROXY`. Awtomatiko na ang mga iyon sa Vercel.

6. I-click ang **Deploy** at hintayin matapos (mga 1 hanggang 2 minuto).
7. Kopyahin ang domain ng backend, halimbawa `https://kike-photobooth-api.vercel.app`. Itabi ito para sa Hakbang 5.

---

## Hakbang 4: Gawin ang tables sa Neon (migrations)

Hindi awtomatiko ang paggawa ng tables. Dapat mong patakbuhin ito isang beses:

1. Sa **local** `backend/.env` mo, palitan ang `DATABASE_URL` ng Neon connection string mula sa Hakbang 1.
   > Gawin ito sa `.env` file lang, huwag sa code.
2. Sa terminal, pumunta sa folder ng backend at patakbuhin:
   ```bash
   cd backend
   npm run db:migrate
   ```
3. Dapat makita mo ang:
   ```
   Applied: 001_init.sql
   Applied: 002_strips_shares.sql
   ...
   Applied: 008_admin_email_codes.sql
   Migrations up to date.
   ```
4. Ibalik ang `DATABASE_URL` sa local `.env` mo kung kinakailangan. Hindi ito mapupunta sa GitHub.

> **Ulitin kapag may bagong migration file** sa `backend/migrations/`. Ligtas patakbuhin ulit ang command. Ina-apply lang nito ang mga bagong file.

---

## Hakbang 5: Subukan ang backend

Buksan ang sumusunod sa browser, gamit ang domain mula sa Hakbang 3:

```
https://kike-photobooth-api.vercel.app/api/health
```

Dapat makita mo ang:

```json
{"status":"ok"}
```

Kung hindi ito lumabas, tingnan ang seksyong **Mga karaniwang error** sa ibaba bago magpatuloy.

---

## Hakbang 6: Ikabit ang backend sa frontend

Ang frontend ay nagpapasa ng `/api` requests sa backend gamit ang `frontend/vercel.json`. Kailangan nitong malaman ang domain ng backend.

1. Buksan ang `frontend/vercel.json` at hanapin ang linyang ito:
   ```json
   { "source": "/api/:path*", "destination": "https://YOUR-BACKEND.vercel.app/api/:path*" },
   ```
2. Palitan ang `YOUR-BACKEND.vercel.app` ng domain mula sa Hakbang 3. Halimbawa:
   ```json
   { "source": "/api/:path*", "destination": "https://kike-photobooth-api.vercel.app/api/:path*" },
   ```
3. I-commit at i-push:
   ```bash
   git add frontend/vercel.json
   git commit -m "Point frontend API rewrite to the Vercel backend"
   git push origin main
   ```

---

## Hakbang 7: I-deploy ang frontend

1. Sa Vercel, i-click ang **Add New > Project** ulit, piliin ang **Kike-Photobooth**.
2. Sa card na **frontend (Vite, /)**, i-click ang **Import single project**.
3. Ayusin ang mga field:

   | Field | Dapat na value |
   |---|---|
   | Project Name | `kike-photobooth` |
   | Root Directory | `frontend` |
   | Application Preset | Vite |

4. Sa **Environment Variables**, idagdag:

   | Name | Value |
   |---|---|
   | `VITE_GOOGLE_CLIENT_ID` | Kapareho ng nasa `frontend/.env.local` mo |

   > Kailangan ng `VITE_` prefix. Ilalagay ang value sa build, kaya dapat ito ilagay bago ang deploy.

5. I-click ang **Deploy**.
6. Kopyahin ang domain ng frontend, halimbawa `https://kike-photobooth.vercel.app`.

---

## Hakbang 8: Payagan ang frontend sa Google sign-in

Hindi gagana ang Google sign-in sa Vercel hangga't hindi mo idinadagdag ang domain.

1. Pumunta sa **Google Cloud Console > APIs & Services > Credentials**.
2. Buksan ang **OAuth 2.0 Client ID** (uri: Web application) na ginagamit mo.
3. Sa **Authorized JavaScript origins**, i-click ang **Add URI** at idagdag:
   ```
   https://kike-photobooth.vercel.app
   ```
   Palitan ng totoong domain ng frontend mo kung iba.
4. I-click ang **Save**. Maaaring tumagal ng ilang minuto bago magkabisa.

---

## Hakbang 9: Subukan ang buong website

Buksan ang frontend domain at subukan ang mga ito:

- [ ] Lumalabas ang home page at gumagana ang navigation
- [ ] Lumalabas ang Google sign-in button at nakakapag-sign in
- [ ] Gumagana ang booth (camera permission) at nakakagawa ng strip
- [ ] Nasa "My Strips" ang na-save na strip
- [ ] Gumagana ang pag-refresh sa page na may ibang URL (hal. `/gallery`)
- [ ] Gumagana ang share link

---

## Mga karaniwang error

| Sintomas | Posibleng dahilan | Ayos |
|---|---|---|
| `/api/health` ay 500 o hindi nagbubukas | Mali o kulang ang environment variables | Tingnan ang Vercel > backend project > **Deployments > Logs**. Kapag may nawawalang variable, sinasabi ng log kung alin. |
| Lumalabas ang `Missing environment variable: DATABASE_URL` | Hindi na-set sa Vercel ang variable | Idagdag sa Settings > Environment Variables, tapos **Redeploy**. |
| Lahat ng API ay "Something went wrong" | Walang tables sa Neon | Patakbuhin ulit ang `npm run db:migrate` (Hakbang 4). |
| Hindi gumagana ang sign-in, may `origin_mismatch` | Hindi pa naidagdag ang domain sa Google | Gawin ang Hakbang 8. |
| Hindi nakaka-sign in pero walang error | Mali ang `SESSION_SECRET` o hindi `production` ang `NODE_ENV` | I-check ang dalawang variable sa Vercel. |
| Nag-fail ang pag-save ng strip, lumalabas na "larger than the 5 MB limit" o walang malinaw na error | Lampas sa 4.5 MB request limit ng Vercel ang strip (lalo na kapag malaki ang GIF) | Kilalang limitasyon. Tingnan ang seksyong **Kilalang limitasyon** sa ibaba. |
| Ang frontend ay 404 kapag nag-refresh sa `/gallery` | Hindi nabasa ang `frontend/vercel.json` | I-check na nasa root ng `frontend` folder ang file at na-push sa GitHub. |
| `/api/...` ay 404 o `ERR_NAME_NOT_RESOLVED` | Hindi pa napalitan ang `YOUR-BACKEND.vercel.app` | Gawin ang Hakbang 6. |

Para makita ang detalye ng error: sa Vercel, buksan ang project, pumunta sa **Deployments**, i-click ang pinakabago, at buksan ang **Logs** o **Runtime Logs**.

---

## Pag-update ng website pagkatapos

Kapag may binago ka sa code:

1. I-commit at i-push sa `main`:
   ```bash
   git add .
   git commit -m "Describe the change"
   git push origin main
   ```
2. Awtomatikong mag-de-deploy ang Vercel para sa parehong project.
3. Kung nagbago ang environment variables, pumunta sa **Settings > Environment Variables** at i-click ang **Redeploy**.
4. Kung may bagong migration, patakbuhin ang `npm run db:migrate` (Hakbang 4).

---

## Kilalang limitasyon

- **4.5 MB request limit ng Vercel.** Maaaring lampas ang pinakamalaking strip (5 MB na binary, o mga 6.7 MB sa base64) sa limit na ito. Kapag nangyari ito, mare-reject ng Vercel ang save bago pa maabot ang app. Pwedeng babaan ang laki ng GIF sa frontend, o ilipat ang imahe sa Vercel Blob. Pagpapasyahan pa ito.
- **Rate limit kada instance.** Dahil maraming instance ang tumatakbo sa Vercel, bawat isa ay may sariling bilang. Mas maluwag ito kaysa sa local, pero sapat pa rin para sa karaniwang gamit.
- **Daily lang ang cron sa Hobby plan.** Naka-set ang trash cleanup sa 3 AM araw-araw (`backend/vercel.json`).
- **Walang file storage.** Lahat ng larawan ay nasa Neon database (`bytea`), kaya walang kailangang i-setup na storage.

---

## Checklist

- [ ] Gumawa ng Neon project at kinopya ang pooled connection string
- [ ] Gumawa ng `SESSION_SECRET` at `CRON_SECRET`
- [ ] I-deploy ang backend (`kike-photobooth-api`) na may tamang env variables
- [ ] Na-test ang `/api/health` ng backend (`{"status":"ok"}`)
- [ ] Na-run ang `npm run db:migrate` sa Neon
- [ ] Pinalitan ang `YOUR-BACKEND.vercel.app` sa `frontend/vercel.json`, at na-push
- [ ] I-deploy ang frontend (`kike-photobooth`) na may `VITE_GOOGLE_CLIENT_ID`
- [ ] Idinagdag ang domain ng frontend sa Google OAuth **Authorized JavaScript origins**
- [ ] Nasubukan ang buong website (checklist sa Hakbang 9)
