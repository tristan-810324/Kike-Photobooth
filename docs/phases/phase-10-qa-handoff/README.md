# Phase 10: QA, seguridad, at handoff

**Nasaan ako:** [Kabuuang plano](../../buildingPhase.md) > phase-10-qa-handoff

**Status:** Bahagyang tapos. Mayroon: 8 API test (auth sa bawat route, per-user privacy, locked capsule leak, share revoke, trash, 200 limit na sabay-sabay), 35-check na browser flow test (desktop at mobile), at 6-check na time capsule test. Wala pa: pagsubok sa totoong camera, sa totoong phone (HTTPS), at sa lumang phone; README handoff.

---


**Layunin:** Masigurong gumagana ang buong daloy, at maayos ang seguridad bago ituring na tapos ang V1.

**Gawain**
- [ ] Buong daloy na pagsubok: landing, login gamit ang Google, booth, pick, edit, save, gallery, download, share, at logout.
- [ ] Pagsubok sa desktop at phone (lokal na HTTPS para sa camera sa phone).
- [ ] Seguridad: bawat strip ay sa user lang makikita; hindi makita ng iba ang naka-lock; gumagana ang bawal na token.
- [ ] Walang password na iniimbak (Google Sign-In, D1). Walang token o secret sa logs at sa frontend.
- [ ] Limit ng upload (5 MB) at tamang error message.
- [ ] Linisin ang code: tanggalin ang mga hindi ginagamit na file (hal. `ScrollGif`, `NextPage`, `App.css` kung wala na talagang gamit).
- [ ] Update ng README at ng env example.
- [ ] Tandaan: ang deployment ay nasa labas ng saklaw ng design na ito (seksyon 12 ng ProjScopev2).

**Deliverable:** Nasubukan ang buong daloy, may checklist ng mga nakitang bug at kung naayos na, at handa na para sa deployment planning.

**Depende sa:** Lahat ng nauna.
