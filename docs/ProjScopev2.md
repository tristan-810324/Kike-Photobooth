# Kike Photobooth: Design Document (v2)

**Status:** Draft v2, naghihintay ng review
**Petsa:** 2026-12-19
**Ano ang bago sa v2:** may competitive analysis na (seksyon 5), may listahan ng mga feature na meron sila at wala pa sa atin, at binago ang hatian ng bersyon (seksyon 8) at ang database at API (seksyon 9).

## 1. Layunin

Isang private na photobooth website para sa magkasintahan, magkaibigan, o pamilya. Bawat user ay may sariling pribadong gallery. Kumukuha sila ng litrato gamit ang camera ng device, pumipili ng 1 hanggang 4 na kuha para sa photo strip, nilalagyan ng dekorasyon, at itinatago sa private na gallery.

**Ang pagkakaiba natin:** karamihan ng online photobooth ay anonymous at one-time (kuha, download, tapos na). Ang Kike Photobooth ay **pribadong lugar ng alaala ng dalawang tao**, na may kwento, laro, at dahilan para bumalik.

## 2. Goals

- Makakuha ng photo strip sa loob ng ilang minuto mula sa pagbukas ng site
- Private ang lahat: kailangan ng login para makita ang gallery
- Maaaring i-download ang strip at i-share sa pamamagitan ng link at QR code
- Gumagana sa desktop at sa phone browser
- Pakiramdam ng totoong booth (hindi lang camera app na may frame)
- May dahilan para bumalik ang user pagkatapos kumuha (time capsule, "on this day", note sa likod ng strip)

## 3. Non-goals (hindi sakop ng bersyon 1 at 2)

- Hindi pampublikong social network
- Hindi pagbabayad o pag-print mismo sa site (download lang, pero print-ready ang file)
- Hindi mobile app (web lang)
- ~~Hindi video recording~~ **Binago:** hindi tunay na video recording, pero **pwede ang GIF o boomerang** na gawa sa mga frame na kinuha na (tingnan ang seksyon 5, hilera 2)
- Hindi AI na nagbabago ng mukha (AI face swap o AI portrait). Kailangan nitong mag-upload ng litrato sa third-party at labag sa private na layunin natin

## 4. Constraints

- **Stack:** PERN (PostgreSQL, Express, React, Node)
- **Frontend:** `frontend/` (React + Vite, may existing na scroll animation at landing page ng Kike)
- **Backend:** `backend/` (Express, `pg` para sa PostgreSQL, `cors`, `dotenv`)
- **Camera:** kailangan ng permiso ng browser. Sa deployment, kailangan ng HTTPS.
- **Storage:** lahat ng litrato ay nasa PostgreSQL (desisyon ng user)

## 5. Competitive analysis: meron sila, wala pa sa atin

Galing ito sa research sa mga online photobooth (Life4Cuts, LensBooth, BeautyPlus, Airbrush), sa mga event booth app (LumaBooth, SimpleBooth, Breeze Booth, Snappic, IncrediBooth), at sa mga open-source na proyekto sa GitHub. Ang "Status" ay kung nasa design natin na.

### 5.1 Mga feature na meron sila at WALA pa sa atin (bago mag-v2 ng doc na ito)

| # | Feature | Sino ang may nito | Status sa atin ngayon | Desisyon |
|---|---------|-------------------|-----------------------|----------|
| 1 | **Kumuha ng 8 hanggang 10 shots, tapos pumili ng pinakamagandang 4** | Korean Life4Cuts | WALA. Dati: pipili ng bilang, iyon na ang strip | **Bersyon 1** |
| 2 | **GIF o boomerang ng session** | Mga event booth app, IncrediBooth, mga online tool | WALA (non-goal dati) | **Bersyon 1** (gawa sa mga frame, hindi video) |
| 3 | **QR code para i-download o buksan ang strip** | Life4Cuts, SimpleBooth, "Snap & Go" sa GitHub | WALA. Share link lang | **Bersyon 1** |
| 4 | **Print-ready na PDF: dalawang magkaparehong strip sa isang 4x6 na sheet** | Life4Cuts, mga online tool na may 4x6 PDF | WALA. Download lang | **Bersyon 1** |
| 5 | **Retake o palitan ang isang litrato, o galawin ang pagkakasunod** | Mga online strip maker | Meron lang na auto-retake. Walang pagpapalit ng isang frame sa editor | **Bersyon 1** |
| 6 | **Hands-free na trigger (taas ng palad para magsimula ng countdown, galaw ng kamay para keep o retake)** | SimpleBooth (touchless mode), LG gesture shot | WALA | **Bersyon 2** |
| 7 | **Trigger gamit ang boses o kindat o pagbuka ng bibig** | SimpleBooth (voice sa iOS), VisionSnap | WALA | **Bersyon 2** (opsyonal) |
| 8 | **Maraming frame at tema, may bagong frame kada linggo; frame pack ng okasyon** | Life4Cuts (birthday frames), Photoism (idol collabs), mga app na may 100+ frames | Petsa at pangalan lang ang frame | **Bersyon 1** (6 hanggang 10 frame), **Bersyon 2** (mga pack ng okasyon) |
| 9 | **Maraming font at custom na background ng strip** | Mini Photobooth (120+ fonts, custom backgrounds) | Text lang, walang pinipiling font | **Bersyon 1** (5 hanggang 8 font) |
| 10 | **Background removal / green screen** | Breeze Booth, Snappic, Curator Live | WALA | **Bersyon 2** (gagawin sa browser, mabigat sa phone) |
| 11 | **Shared booth (dalawang tao sa magkaibang lugar, sabay ang shutter)** | **LensBooth** (libre, walang sign-up) | WALA. Wala ring pairing ng dalawang account | **Bersyon 2**. Tandaan: hindi ito unique, meron na nito ang LensBooth |
| 12 | **Live Photo o video strip** (maikling clip sa pagitan ng mga shot) | IncrediBooth, Life4Cuts (video clip via QR) | WALA | **Hindi muna.** Mas mabigat ang storage. Ang GIF (hilera 2) ang kapalit |
| 13 | **Booth skins / vintage na itsura ng buong booth** | My Vintage Photo Booth (skins), Groovy Photo Booth | Frame lang, walang tema ang mismong booth | **Bersyon 1** (1 hanggang 2 skin), ang iba sa V2 |
| 14 | **Comments at reaksyon sa litrato sa shared album** | WedShoots, Wedbox | WALA | **Bersyon 2** (reaksyon at maikling komento ng isa't isa) |
| 15 | **Offline queue** (hindi mawawala ang kuha kapag nawala ang internet) | Curator Live | WALA | **Bersyon 2** (i-save muna sa browser bago i-upload) |
| 16 | **Walang upload ang litrato (lahat ay sa browser lang)** | Maraming libreng online booth ang nagpapahayag nito | **Hindi tayo ganito.** Naka-save sa PostgreSQL ang strip | Tingnan ang seksyon 5.3 |

### 5.2 Mga feature ng event booth na sadyang HINDI natin kukunin

Pang-negosyo ang mga ito at hindi bagay sa private na booth ng dalawang tao:
- Data capture at surveys, analytics, branding at white-label
- Pag-connect ng DSLR, 360 spinner, robotic arm, direct printer
- Subscription at paywall
- AI face swap at AI portrait (tingnan ang non-goals)

### 5.3 Tungkol sa "walang upload" na pangako ng iba

Maraming online booth ang nagbebenta ng "100% private, runs in your browser, nothing is uploaded." Dahil sa desisyon nating itago ang litrato sa PostgreSQL, hindi natin masasabi iyan. Ang kaya nating sabihin ay **"pribado sa inyong dalawa lang"**. Mga hakbang para lumakas ang pangakong iyon:
- Lahat ng pag-edit (filter, layout, sticker) ay nangyayari sa browser. Ang final na strip lang ang ina-upload, at kapag pinindot mo na ang Save
- Walang third-party na analytics o ad
- Ang share link ay may random na token at pwedeng bawiin
- Opsyonal sa susunod: i-encrypt ang strip bago i-save (pag-isipan sa V2)

## 6. Ang magiging pagkakaiba natin (hindi pa nakita sa mga na-research)

Wala akong nakitang ganito sa mga online booth na tiningnan ko. Ito ang dapat maging kuwento ng Kike Photobooth:

| # | Twist | Ano ito | Hirap | Bersyon |
|---|-------|---------|-------|---------|
| A | **Booth experience** | Kurtina na bumubukas, flash, shutter sound, at ang strip ay dahan-dahang lumalabas sa slot | Madali | 1 |
| B | **Pose prompts** | Random na hamon bawat shot ("yakap," "kunwari galit," "tawa nang malakas"). May deck ng prompts | Madali | 1 |
| C | **Time capsule** | I-lock ang strip hanggang sa petsang pipiliin (anniversary, birthday). Blurred at may countdown | Madali | 1 |
| D | **Likod ng strip** | I-flip ang strip at makikita ang sulat-kamay na note, petsa, kanta, at lugar | Katamtaman | 1 (kung may oras), kung hindi, 2 |
| E | **Developing animation** | Lumalabas ang strip na parang polaroid na nagde-develop, may film grain | Madali | 1 |
| F | **"On this day"** | Sa gallery: "Isang taon na ang nakalipas ngayon..." | Madali | 2 |
| G | **Kiss/yakap detection** | Awtomatikong kumukuha kapag nagdikit ang mukha ng dalawa (may open-source na ganito sa GitHub, ang KissMachine, na nag-trigger ng countdown kapag malapit na ang dalawang tao) | Katamtaman | 2 (opsyonal) |
| H | **Duet mode** | Dalawang tao sa magkaibang lugar. Pwede nating gawin, pero ginawa na ito ng LensBooth, kaya ang kaibahan natin ay ang private na gallery at ang mga twist A hanggang F | Mahirap | 2 |

Dalawa lang sa mga ito ang malaking pagbabago sa backend: C (isang column) at D (isang column). Halos puro frontend ang iba.

## 7. Approaches na pinag-isipan

| Bahagi | Pinili | Alternatibo | Bakit |
|--------|--------|-------------|-------|
| Login | Google Sign-In (OAuth 2.0) | Email at password | Desisyon sa buildingPhase Batch 1: walang password na iimbak, mas madali para sa user |
| Storage | PostgreSQL mismo (`bytea`) | Cloud (S3, Cloudinary), server folder | Desisyon ng user. Tandaan: lalaki ang database habang dumarami ang strip (mga 1 hanggang 3 MB bawat strip, dagdag na GIF kung meron) |
| Edit | Canvas sa browser | Server-side image processing | Mas mabilis, walang dagdag na server load |
| Daloy ng booth | State machine sa frontend (hal. XState o simpleng reducer): idle, countdown, capture, review, pick, edit, save | Maraming `useState` na magkakagulo | May open-source na photobooth sa GitHub ("Snap & Go") na gumagamit ng XState para dito. Mas madaling dagdagan ng gesture trigger at retake mamaya |
| GIF | Ginagawa sa browser mula sa mga frame | Ginagawa sa server | Walang dagdag na server load |
| Gesture trigger (V2) | MediaPipe hand landmarks sa browser | Server-side detection | Gumagana sa JavaScript, walang upload. May babala: ang mga trigger na batay sa ekspresyon ay minsan lang tama (mga 55% sa isang pagsubok ng TikTok), kaya kailangan ng hold-gate (hawakan ang galaw nang ilang segundo bago mag-trigger) |

## 8. Hatian ng bersyon

### Bersyon 1 (ang unang gagawin)

**Pangunahing daloy**
- Login gamit ang Google Sign-In (kahit sinong Google account)
- Live camera preview na may countdown (3-2-1), flash, at shutter sound
- Timer na pwedeng i-adjust (3, 5, o 10 segundo)
- **Kumuha ng 8 shots (pwedeng 6 hanggang 10), tapos pumili ng 1 hanggang 4 para sa strip** *(bago)*
- Pose guide (outline o silhouette)
- **Pose prompts bawat shot, may toggle para patayin** *(bago)*
- Auto-retake kapag hindi maganda ang kuha
- **Retake o palitan ang isang litrato at galawin ang pagkakasunod sa editor** *(bago)*

**Itsura at edit**
- Filters (black and white, vintage, film grain)
- Frames na may petsa at pangalan, **6 hanggang 10 frame sa simula** *(dinagdagan)*
- Layout options (vertical, horizontal, grid, polaroid)
- Stickers, text (**5 hanggang 8 font**), at drawing *(dinagdagan)*
- Caption o mensahe sa strip
- **Booth experience: kurtina, flash, shutter sound, strip na lumalabas sa slot** *(bago)*
- **Developing animation at film grain** *(bago)*
- **1 hanggang 2 booth skin (hal. 1970s, klasikong itim)** *(bago)*

**Alaala**
- Gallery ng lahat ng strip, may trash na 30 araw bago tuluyang mabura
- **Time capsule: i-lock ang strip hanggang sa petsa** *(bago)*
- **Likod ng strip: note, kanta, lugar** *(bago, kung may oras)*

**Output at share**
- Download bilang image o PDF
- **PDF na print-ready: dalawang strip sa isang 4x6 na sheet** *(bago)*
- **GIF o boomerang ng session** *(bago)*
- Share link
- **QR code para sa share link** *(bago)*

### Bersyon 2
- Timeline ng mga alaala
- **"On this day" sa gallery** *(bago)*
- Mga tema ng okasyon at frame pack (pasko, birthday, anniversary)
- Family album
- Birthday mode
- **Hands-free na trigger gamit ang kamay (palad para magsimula, galaw para keep o retake)** *(bago)*
- **Trigger gamit ang boses o kindat** *(bago, opsyonal)*
- **Background removal at green screen sa browser** *(bago)*
- **Duet mode (dalawang tao sa magkaibang lugar)** *(bago)*
- **Reaksyon at maikling komento sa strip** *(bago)*
- **Offline queue para hindi mawala ang kuha** *(bago)*
- **Kiss/yakap detection** *(bago, opsyonal)*
- Opsyonal na encryption ng strip

## 9. Mga pangunahing bahagi

### Frontend
- **Login page:** Google Sign-In
- **Booth page:** camera preview, kurtina at flash, countdown, timer, pose guide, pose prompts, pagkuha ng 6 hanggang 10 shots, auto-retake
- **Pick page:** pagpili ng pinakamagandang 1 hanggang 4 mula sa mga kuha *(bago)*
- **Editor page:** layout, filters, frames, stickers, text, drawing, caption, pagpapalit ng frame, likod ng strip, time capsule lock
- **Gallery page:** listahan ng strip, download, share link, QR code, GIF, mga naka-lock na strip na may countdown
- **Share page** (publiko, may token): ang strip lang, may developing animation, walang login

### Backend (API)
- `POST /api/auth/google`: tanggapin ang Google ID token, beripikahin, gumawa o i-update ang user, at mag-set ng httpOnly cookie
- `POST /api/auth/logout`: burahin ang cookie
- `GET /api/auth/me`: ang kasalukuyang user (kapag may cookie)
- `POST /api/strips`: mag-save ng bagong strip (kasama ang image data, at opsyonal na `gif`, `back_note`, `unlock_at`)
- `GET /api/strips`: listahan ng strip ng user (ang naka-lock ay walang image hanggang sa `unlock_at`)
- `GET /api/strips/:id`: isang strip na may image (tinatanggihan kapag naka-lock pa)
- `DELETE /api/strips/:id`: burahin ang strip
- `POST /api/strips/:id/share`: gumawa ng share link (ang frontend ang gumagawa ng QR code mula rito)
- `DELETE /api/strips/:id/share`: bawiin ang share link *(bago)*

### Database (PostgreSQL)
- **users:** `id`, `google_sub` (unique), `email`, `name`, `avatar_url`, `created_at`
- **strips:** `id`, `user_id`, `image` (`bytea`), `gif` (`bytea`, nullable) *(bago)*, `photo_count` (1 hanggang 4), `caption`, `back_note` (nullable) *(bago)*, `unlock_at` (nullable) *(bago)*, `layout`, `frame_id` *(bago)*, `deleted_at` (nullable, trash na 30 araw), `created_at`
- **shares:** `id`, `strip_id`, `token` (unique), `created_at`, `revoked_at` (nullable) *(bago)*
- **Bersyon 2:** `reactions` (`strip_id`, `user_id`, `emoji`, `comment`, `created_at`) at `sessions` para sa duet mode

Ang pose prompts at ang listahan ng mga frame ay nasa frontend lang sa V1, kaya walang dagdag na table.

## 10. Mga desisyon na ginawa ko (my call, pwede mong baguhin)

- **Ang "4x4"** ay binasa ko bilang "4 na litrato sa strip", base sa sagot mo.
- **Format ng image:** JPEG na naka-compress sa browser bago i-upload, para mas maliit ang laki sa database.
- **Password:** walang password. Google Sign-In ang gamit (buildingPhase, Batch 1).
- **Login session:** httpOnly cookie na may expiry na 7 araw (buildingPhase, Batch 3).
- **Max na laki ng strip:** 5 MB (kasama ang GIF kung meron), para hindi mabigat ang database.
- **Share link:** random na token, hindi ang ID, para hindi madaling hulaan.
- **Time capsule:** ang server ang nagpapasya kung naka-lock pa, hindi ang frontend, para hindi ma-bypass sa pamamagitan ng pagbabago ng petsa sa device.
- **Shoot-more-pick-best:** ang mga hindi napiling kuha ay hindi ise-save sa database. Nasa memory lang ng browser hanggang sa pindutin ang Save.
- **AI na nagbabago ng mukha:** hindi isasama (tingnan ang non-goals).

## 11. Mga sagot sa mga tanong

Nasagot na ang lahat ng tanong. Ito ang mga sagot: (1) bukas sa kahit sinong Google account; (2) kahit sino may link; (3) may trash na 30 araw; (4) mobile muna; (5) Duet mode sa V2; (6) OK ang GIF sa V1; (7) hindi muna ang encryption. Tingnan ang `buildingPhase.md` para sa detalye.

Dati nakalista rito ang mga tanong:

1. Ilang tao ang pwedeng mag-login? Dalawa lang ba talaga (ikaw at ang gf mo), o pwedeng dumami?
2. Kapag nag-share ka ng link, sinong pwedeng makakita? Kahit sino na may link, o kailangan ding naka-login? (Ang draft na ito ay ipinapalagay na kahit sino na may link, at pwedeng bawiin.)
3. Gusto mo bang mabura ang strip sa database kapag binura mo sa gallery, o may "trash" muna?
4. Mobile muna ba ang priority, o desktop? (Mas mahalaga na ito ngayon, kasi ang booth experience, GIF, at hands-free na trigger ay mas bagay sa phone.)
5. Magkasama ba kayo madalas gumamit, o minsan magkalayo? Kung magkalayo, ililipat natin ang Duet mode sa Bersyon 1, pero tandaan na meron na itong LensBooth.
6. Okay ba sa iyo na payagan na ang GIF o boomerang kahit "no video recording" ang dating non-goal?
7. Gusto mo bang gawing opsyon ang encryption ng strip, kahit mas kumplikado?

## 12. Labas sa design na ito

- Ang plano ng implementation (ito ang susunod na hakbang, pagkatapos ng approval)
- Ang deployment at hosting

## 13. Pinagkunan ng research

Mga pinagkunan: ang Life4Cuts guide at mga artikulo (Korea JoongAng Daily, Seoul Tourism, Daebak), LensBooth (AlternativeTo, Peerlist), SimpleBooth touchless mode docs, mga App Store listing ng LumaBooth, Breeze Booth, Snappic, IncrediBooth, Mini Photobooth, Wedbox, at WedShoots, ang online photo booth tool ng madegooddesigns.com, ang artikulo ng dev.to tungkol sa photo booth effects, ang gesture recognition na gumagamit ng MediaPipe (Fishjam), at ang mga GitHub repo na `dannycahyo/kiosk` (Snap & Go), `orangecoding/photobooth.js`, `photobooth-app/photobooth-app`, at `andijakl/KissMachine`. Hindi ko nakuhang i-search ang GitHub gamit ang CLI, kaya galing sa web search ang mga repo na iyon. Kailangan pang suriin ang kasalukuyang lisensya at kalagayan ng bawat isa kung gagamitin natin ang code nila.
