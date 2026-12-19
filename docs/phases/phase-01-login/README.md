# Phase 1: Pundasyon, database at login

**Nasaan ako:** [Kabuuang plano](../../buildingPhase.md) > phase-01-login

**Status:** Tapos. Kasama na ang protected routes (`RequireAuth`), nasubok sa browser. Wala pang protected page dahil wala pa ang gallery, download, o share (Phase 2 at 5).

---


**Layunin:** May tunay na account, database, at proteksyon ng mga page bago ang anumang strip.

**Status ng Phase 1 (2026-12-19):**
- Tapos sa code: Google login, httpOnly cookie session, login page, backend TypeScript, at Vite proxy. Na-verify: typecheck, build, mga auth route (401, 400, logout), at rendering ng login page sa desktop at mobile.
- Tapos na: Google Client ID (D11), `DATABASE_URL` at migration, buong login at `GET /api/auth/me` na may database, React Router (D7), at user menu. Hindi pa tapos: protected routes (naka-handa ang plano sa D17, wala pang protected page).
- Nasubok na ang totoong Google sign-in sa `http://localhost:5173` gamit ang Client ID (Authorized JavaScript origins).

**Backend**
- [x] Gumawa ng database schema: `users` (may `google_sub`, walang `password_hash`). Nakasulat sa `backend/migrations/001_init.sql`, hindi pa naipapatakbo (kailangan ang tamang `DATABASE_URL`)
- [x] Gumawa ng migration script
- [x] (binago, D1) `POST /api/auth/google`: beripikahin ang Google ID token gamit ang `google-auth-library`, i-upsert ang user, at mag-set ng httpOnly cookie. Walang password, kaya walang `register` na endpoint
- [x] (pinalitan ng `POST /api/auth/google`) Magbalik ng session cookie na may 7 araw na expiry (D10). Dagdag: `POST /api/auth/logout` at `GET /api/auth/me`
- [x] Middleware na nagbabantay (`requireAuth`, 401 kapag walang valid na session)
- [x] Error handling: generic na mensahe sa user, detalye sa log lang

**Frontend**
- [x] Page na `/login` (Google button, error state, at `?next=` na protektado laban sa open redirect). Walang hiwalay na `/register` dahil iisang flow ang sign in at sign up sa Google
- [x] Token sa httpOnly cookie (D10). Hindi ito nababasa ng JavaScript
- [x] Protected routes: `RequireAuth` (`features/auth/RequireAuth.tsx`) na nagpapadala sa `/login?next=` kapag walang session. Nasubok sa browser. Gagamitin ito ng bawat protected page sa susunod na phase
- [x] Vite proxy para sa `/api` (D19)
- [x] Routing na naka-React Router (D7), kasama ang curtain transition, hash scroll, back/forward, at `/login?next=`. Nasubok sa browser
- [x] User menu na may sign out button (`features/auth/AccountMenu.tsx`), nakikita kapag naka-sign in. Nasubok gamit ang mock na auth API

**Deliverable:** Makakapag-register ng dalawang account, makakapag-login, at hindi makakapasok sa mga protected page nang walang login.

**Depende sa:** Phase 0.
