# Kike Photobooth: Build Plan (Overview)

**Petsa:** 2026-12-19
**Kaugnay na dokumento:** [ProjScopev2.md](ProjScopev2.md) (design at scope), [Designguide.md](Designguide.md) (visual at animation)

Bawat phase ay may sariling folder sa `docs/phases/`. Ang bawat `README.md` ay may gawain, checklist, at desisyon ng phase na iyon. Ito ang index para malaman kung nasaan na tayo.

## Index ng mga phase

| Phase | Folder | Status |
|-------|--------|--------|
| 0 | [Phase 0: Desisyon at setup](phases/phase-00-setup/README.md) | Tapos |
| 1 | [Phase 1: Pundasyon, database at login](phases/phase-01-login/README.md) | Tapos |
| 2 | [Phase 2: Booth core, camera at pagkuha ng kuha](phases/phase-02-booth-core/README.md) | Tapos sa code |
| 3 | [Phase 3: Pick at retake](phases/phase-03-pick-retake/README.md) | Tapos sa code |
| 4 | [Phase 4: Editor](phases/phase-04-editor/README.md) | Tapos sa code |
| 5 | [Phase 5: Save at gallery](phases/phase-05-save-gallery/README.md) | Tapos sa code |
| 6 | [Phase 6: Time capsule at likod ng strip](phases/phase-06-time-capsule/README.md) | Tapos sa code |
| 7 | [Phase 7: Output, download, PDF, GIF, at QR](phases/phase-07-output/README.md) | Tapos sa code |
| 8 | [Phase 8: Share link](phases/phase-08-share/README.md) | Tapos sa code |
| 9 | [Phase 9: Booth experience at polish](phases/phase-09-booth-experience/README.md) | Bahagyang tapos |
| 10 | [Phase 10: QA, seguridad, at handoff](phases/phase-10-qa-handoff/README.md) | Bahagyang tapos |
| 11 | [Bersyon 2 (buod lang)](phases/bersyon-2/README.md) | Hindi pa planado nang detalyado |

---

## 1. Ang daloy ng isang online photo booth (ang sinusundan natin)

Ganito gumagana ang mga online photo booth, at ito ang sinusundan ng disenyo natin:

```
Landing page
   -> Login o register
   -> Booth: payagan ang camera
   -> Countdown (3, 2, 1), flash, shutter
   -> Kumuha ng 8 shots (pose prompt sa bawat isa)
   -> Pick: piliin ang 1 hanggang 4 na pinakamaganda
   -> Edit: layout, filter, frame, sticker, text, caption
   -> Save: naka-compress na JPEG papunta sa server
   -> Resulta: download, PDF na 4x6, GIF, QR code
   -> Gallery: listahan ng strips, time capsule, likod ng strip
   -> Share link (publiko, may token, pwedeng bawiin)
```

Ang mahalagang prinsipyo mula sa scope: **ang mga hindi napiling kuha ay hindi ise-save sa database.** Nasa memory lang ng browser ang lahat hanggang pindutin ang Save.

---

## 2. Buod ng mga phase

| Phase | Pangalan | Pangunahing output | Depende sa |
|-------|----------|--------------------|------------|
| 0 | Desisyon at setup | Sagot sa mga tanong ng scope, naayos na project setup | Wala |
| 1 | Pundasyon: database at login | Gumagana ang register, login, at proteksyon ng pages | Phase 0 |
| 2 | Booth core: camera at pagkuha ng kuha | Live camera, countdown, 8 shots, pose prompts | Phase 0 (pwedeng kasabay ng Phase 1) |
| 3 | Pick at retake | Pagpili ng 1 hanggang 4, auto-retake, pagpapalit ng kuha | Phase 2 |
| 4 | Editor | Layout, filters, frames, stickers, text, drawing, caption | Phase 3 |
| 5 | Save at gallery | Naisasave ang strip sa PostgreSQL, listahan at pagbubukas nito | Phase 1, Phase 4 |
| 6 | Time capsule at likod ng strip | Naka-lock na strip hanggang sa petsa, note sa likod | Phase 5 |
| 7 | Output: download, PDF, GIF, QR | Print-ready na PDF, GIF o boomerang, QR code | Phase 5 |
| 8 | Share link | Publikong share page na may token, pwedeng bawiin | Phase 5 |
| 9 | Booth experience at polish | Kurtina, flash, shutter, developing animation, skins | Phase 2, Phase 4 |
| 10 | QA, seguridad, at handoff | Nasubukan sa desktop at phone, nalinis ang mga bug | Lahat ng nauna |

**Tala sa order:** Ang Phase 2 (camera) ay pwedeng gawin kasabay ng Phase 1 (backend), dahil hindi kailangan ng database para makita at makuha ang camera. Ang Phase 9 (polish) ay huling bahagi ng frontend, kaya hindi ito dapat unahin kung hindi pa stable ang daloy.

---

## 15. Mga panganib at paalala

| Panganib | Epekto | Paano natin babantayan |
|----------|--------|------------------------|
| Mabigat ang database dahil sa `bytea` | Lumalaki ang PostgreSQL habang dumarami ang strip | Naka-compress na JPEG, limit na 5 MB, at tingnan ang laki sa bawat phase |
| Mabigat ang canvas sa lumang phone | Lag sa editor | Subukan agad sa phone sa Phase 4, bawasan ang effects kung kailangan |
| Hindi gumagana ang camera sa non-HTTPS | Hindi makakapag-shoot | Localhost muna, HTTPS sa deployment |
| Nalalampasan ang time capsule sa pagbabago ng petsa | Nabubuksan ang strip nang maaga | Server ang nagpapasya (Phase 6) |
| Masyadong maraming feature sa V1 | Hindi matatapos | Sundin ang order ng phase, at ilipat sa V2 ang mga kulang sa oras (likod ng strip, skins) |

---

## 16. Mga susunod na hakbang

1. Sagutin ang mga tanong sa Phase 0.
2. I-approve ang plan na ito, o sabihin kung may babaguhin.
3. Simulan ang Phase 1 at Phase 2.

---
