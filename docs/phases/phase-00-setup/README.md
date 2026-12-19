# Phase 0: Desisyon at setup

**Nasaan ako:** [Kabuuang plano](../../buildingPhase.md) > phase-00-setup

**Status:** Tapos. Napagdesisyunan na ang lahat (Batch 1 hanggang 6), gumagana ang database, at naka-set na ang Google Client ID.

---


**Layunin:** Masagot ang mga bukas na tanong bago magsulat ng code, para hindi maulit ang trabaho.

**Gawain**
- [x] Sagutin ang mga tanong sa seksyon 11 ng ProjScopev2 (nakasulat na):
  - Ilan ang account (dalawa lang, o pwedeng dumami)?
  - Sino ang makakakita ng share link (kahit sino may link, o kailangan naka-login)?
  - Hard delete o may trash muna sa gallery?
  - Mobile muna o desktop muna? (Iminumungkahi ko: mobile muna, para sa booth experience at gesture.)
  - Magkasama ba kayo gumamit, o magkalayo? (Nakakaapekto ito sa Duet mode.)
  - OK ba ang GIF o boomerang kahit "no video" ang dating non-goal?
  - Gusto ba ang opsyonal na encryption?
- [x] Pag-desisyunan ang routing: React Router (D7). Naipatupad na sa Phase 1 (`BrowserRouter` sa `main.tsx`, `Routes` sa `App.tsx`).
- [x] Pag-desisyunan ang backend (TypeScript na, D-batch): mananatili bang JavaScript, o iko-convert sa TypeScript para pareho ang frontend at backend. (Iminumungkahi kong TypeScript para pareho.)
- [x] I-confirm ang database: PostgreSQL local, database `kike_photobooth`, at ang `DATABASE_URL` sa `backend/.env`.
- [x] Listahan ng env variable: `backend/.env.example` (`PORT`, `DATABASE_URL`, `GOOGLE_CLIENT_ID`, `SESSION_SECRET`) at `frontend/.env.local` (`VITE_GOOGLE_CLIENT_ID`).

**Mga desisyon na napagkasunduan (Batch 1)**

| # | Tanong | Desisyon | Epekto sa plano |
|---|--------|----------|-----------------|
| D1 | Login | **Google Sign-In (OAuth 2.0)**, papalitan ang email at password na nasa scope (seksyon 7) | Walang bcrypt at walang password sa database. Ang `users` table ay may `google_sub` (unique), `email`, `name`, `avatar_url`. Ang backend ang bumeberipika ng Google ID token. |
| D2 | Ilan ang account | **Pwedeng dumami**: kahit sinong may Google account (kinumpirma sa Batch 2) | Kailangan ng per-user na pagbabantay (bawat user ay makikita lang ang sarili niyang strips). Ang "dalawang tao" ay nagiging layunin ng user, hindi limitasyon ng system. |
| D3 | Sino ang makakakita ng share link | **Kahit sino may link**, random na token, pwedeng bawiin | Tugma sa scope (seksyon 10). Walang login sa share page. |
| D4 | Pagbura sa gallery | **May trash muna, 30 araw** | Dagdag na column na `deleted_at` sa `strips`. Kailangan ng paraan para tuluyang burahin pagkatapos ng 30 araw (Batch 2). |
| D5 | Device na uunahin | **Mobile muna** | Mobile layout at touch ang unang i-test. Desktop ay susunod, pero hindi ito ang unang aayusin. |

**Epekto ng D1 at D2 sa scope:** Na-update na ang ProjScopev2 (Batch 4) para tugma sa Google login at bukas na accounts.

**Mga desisyon na napagkasunduan (Batch 2)**

| # | Tanong | Desisyon | Epekto sa plano |
|---|--------|----------|-----------------|
| D6 | Sino ang pwedeng mag-login | **Kahit sinong Google account** | Walang allowlist. Ang privacy ay per-user: bawat user ay makikita lang ang sarili niyang strips at shares. |
| D7 | Routing | **React Router** | Naipatupad na sa Phase 1. Kasama rito ang protected routes at ang route ng share page (`/s/:token`). |
| D8 | Backend language | **TypeScript** | Iko-convert ang `backend/` sa TypeScript sa Phase 1. Shared types para sa API responses at database rows. |
| D9 | Pagbura ng expired na trash | **Scheduled job araw-araw** | Isang cron job sa backend na nagbubura ng mga strip na lampas 30 araw sa `deleted_at`. |

**Mga desisyon na napagkasunduan (Batch 3)**

| # | Tanong | Desisyon | Epekto sa plano |
|---|--------|----------|-----------------|
| D10 | Login session | **httpOnly cookie** | Hindi mababasa ng JavaScript ang token. Kailangan ng CSRF protection, `SameSite` setting, at `Secure` flag sa HTTPS. Iwas sa localStorage. |
| D11 | Google Cloud | **Wala pa, gagawin natin** | Sa Phase 0 o 1, gagabayan kita sa paggawa ng project, OAuth consent screen, at Client ID. Kailangan ang redirect URI para sa localhost at sa deployment. |
| D12 | Database | **Local PostgreSQL** | Naka-install sa computer. Ang `DATABASE_URL` ay nasa `backend/.env`. Kapag nag-deploy na, pag-iisipan ulit ang hosting. |
| D13 | Encryption ng strip | **Hindi muna** | Hindi isasama sa V1. Nasa V2 bilang opsyon (seksyon 8 ng ProjScopev2). |

**Mga desisyon na napagkasunduan (Batch 4)**

| # | Tanong | Desisyon | Epekto sa plano |
|---|--------|----------|-----------------|
| D14 | GIF o boomerang | **Isama sa V1** (gawa sa mga frame sa browser, hindi video) | Phase 7 ang may GIF. Ang `strips.gif` ay nasa schema na. |
| D15 | Duet mode | **V2** | Walang sessions table o real-time sync sa V1. |
| D16 | I-update ang ProjScopev2 | **Oo** | Na-update na ang scope para tugma ang mga desisyon.

**Deliverable:** Nakasulat ang mga sagot sa seksyon 11 sa ProjScopev2, at gumagana ang `GET /api/db-test` sa backend.

**Mga desisyon na napagkasunduan (Batch 5)**

| # | Tanong | Desisyon | Epekto sa plano |
|---|--------|----------|-----------------|
| D17 | Login gate | **Booth at editor ay bukas agad, walang login.** Kailangan ng login para sa **download, share, at pag-save sa gallery** | Public ang `/booth` at `/edit`. Protektado ang download, share, save, at gallery. Ang share page para sa tatanggap ay publiko pa rin (walang login). |
| D18 | Limit ng strip | **200 strips bawat user** | Server-side na check sa `POST /api/strips`. Tatanggihan ang lampas sa 200, na may malinaw na mensahe. |
| D19 | Dev proxy | **Vite proxy para sa `/api`** | Sa `vite.config.ts`, ipapasa ang `/api` sa backend. Walang CORS na kailangan, at gagana ang httpOnly cookie sa localhost. |

**Mga desisyon na napagkasunduan (Batch 6)**

| # | Tanong | Desisyon | Epekto sa plano |
|---|--------|----------|-----------------|
| D20 | Strip ng bisita na na-redirect sa login | **Ibalik pagkatapos mag-login** | Ise-save ang pending na strip sa `sessionStorage` bago mag-redirect, at itutuloy ang save o download pagkatapos ng login. Kailangan ng limit sa laki ng `sessionStorage` (karaniwang 5 MB), kaya i-check ang laki bago i-store. |
| D21 | Makikita ng tatanggap sa share page | **Strip lang** | Walang pangalan o impormasyon ng gumawa sa `GET` ng share. Ang developing animation lang ang idinadagdag. |
| D22 | Trash UI | **Tab na Trash sa gallery** | Parehong gallery page, may tab na Trash. May Restore at Delete forever. Walang hiwalay na `/trash` page. |

**Status ng deliverable (2026-12-19):**
- [x] Nakasulat ang mga sagot sa ProjScopev2 (Batch 1 hanggang 4)
- [x] `GET /api/health` gumagana
- [x] `GET /api/db-test` gumagana na: `connected: true`. Naayos ang `DATABASE_URL` at na-run ang migration.

**Depende sa:** Wala.
