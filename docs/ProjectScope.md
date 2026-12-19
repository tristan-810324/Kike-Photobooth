# Kike Photobooth: Design Document

**Status:** Draft, naghihintay ng review
**Petsa:** 2026-12-18

## 1. Layunin

Isang private na photobooth website para sa dalawang tao (magkasintahan o pamilya). Kumukuha sila ng litrato gamit ang camera ng device, pumipili ng 1 hanggang 4 na kuha para sa photo strip, nilalagyan ng dekorasyon, at itinatago sa private na gallery.

## 2. Goals

- Makakuha ng photo strip sa loob ng ilang minuto mula sa pagbukas ng site
- Private ang lahat: kailangan ng login para makita ang gallery
- Maaaring i-download ang strip at i-share sa pamamagitan ng link
- Gumagana sa desktop at sa phone browser

## 3. Non-goals (hindi sakop ng bersyon 1 at 2)

- Hindi pampublikong social network
- Hindi pagbabayad o pag-print mismo sa site (download lang)
- Hindi mobile app (web lang)
- Hindi video recording

## 4. Constraints

- **Stack:** PERN (PostgreSQL, Express, React, Node)
- **Frontend:** `frontend/` (React + Vite, may existing na scroll animation at landing page ng Kike)
- **Backend:** `backend/` (Express, `pg` para sa PostgreSQL, `cors`, `dotenv`)
- **Camera:** kailangan ng permiso ng browser. Sa deployment, kailangan ng HTTPS.
- **Storage:** lahat ng litrato ay nasa PostgreSQL (desisyon ng user)

## 5. Approaches na pinag-isipan

| Bahagi | Pinili | Alternatibo | Bakit |
|--------|--------|-------------|-------|
| Login | Email at password | Google login | Mas simple, walang third-party na setup |
| Storage | PostgreSQL mismo (`bytea`) | Cloud (S3, Cloudinary), server folder | Desisyon ng user. Tandaan: lalaki ang database habang dumarami ang strip (mga 1 hanggang 3 MB bawat strip) |
| Edit | Canvas sa browser | Server-side image processing | Mas mabilis, walang dagdag na server load |

## 6. Hatian ng bersyon

### Bersyon 1 (ang unang gagawin)
- Login at registration (dalawang account)
- Live camera preview na may countdown (3-2-1)
- Pagpili ng bilang ng litrato (1 hanggang 4)
- Sunod-sunod na shots
- Pose guide (outline o silhouette)
- Timer na pwedeng i-adjust (3, 5, o 10 segundo)
- Auto-retake kapag hindi maganda ang kuha
- Filters (black and white, vintage)
- Frames na may petsa at pangalan
- Layout options (vertical, horizontal, grid, polaroid)
- Stickers, text, at drawing
- Caption o mensahe sa strip
- Gallery ng lahat ng strip
- Download bilang image o PDF
- Share link

### Bersyon 2
- Timeline ng mga alaala
- Mga tema ng okasyon
- Family album
- Birthday mode

## 7. Mga pangunahing bahagi

### Frontend
- **Login page:** email at password
- **Booth page:** camera preview, countdown, timer, pose guide, pagkuha ng shots, auto-retake
- **Editor page:** pagpili ng litrato, layout, filters, frames, stickers, text, drawing, caption
- **Gallery page:** listahan ng strip, download, share link

### Backend (API)
- `POST /api/auth/register`: gumawa ng account
- `POST /api/auth/login`: mag-login, magbalik ng token
- `POST /api/strips`: mag-save ng bagong strip (kasama ang image data)
- `GET /api/strips`: listahan ng strip ng user
- `GET /api/strips/:id`: isang strip na may image
- `DELETE /api/strips/:id`: burahin ang strip
- `POST /api/strips/:id/share`: gumawa ng share link

### Database (PostgreSQL)
- **users:** `id`, `email` (unique), `password_hash`, `created_at`
- **strips:** `id`, `user_id`, `image` (`bytea`), `photo_count` (1 hanggang 4), `caption`, `created_at`
- **shares:** `id`, `strip_id`, `token` (unique), `created_at`

## 8. Mga desisyon na ginawa ko (my call, pwede mong baguhin)

- **Ang "4x4"** ay binasa ko bilang "4 na litrato sa strip", base sa sagot mo.
- **Format ng image:** JPEG na naka-compress sa browser bago i-upload, para mas maliit ang laki sa database.
- **Password:** naka-hash gamit ang bcrypt. Hindi ise-save ang plain text.
- **Login token:** JWT na may expiry na 7 araw.
- **Max na laki ng strip:** 5 MB, para hindi mabigat ang database.
- **Share link:** random na token, hindi ang ID, para hindi madaling hulaan.

## 9. Mga tanong na kailangan mo pang sagutin

1. Ilang tao ang pwedeng mag-login? Dalawa lang ba talaga (ikaw at ang gf mo), o pwedeng dumami?
2. Kapag nag-share ka ng link, sinong pwedeng makakita? Kahit sino na may link, o kailangan ding naka-login?
3. Gusto mo bang mabura ang strip sa database kapag binura mo sa gallery, o may "trash" muna?
4. Mobile muna ba ang priority, o desktop?

## 10. Labas sa design na ito

- Ang plano ng implementation (ito ang susunod na hakbang, pagkatapos ng approval)
- Ang deployment at hosting
