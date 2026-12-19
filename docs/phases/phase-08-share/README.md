# Phase 8: Share link

**Nasaan ako:** [Kabuuang plano](../../buildingPhase.md) > phase-08-share

**Status:** Tapos sa code, API test, at browser test. shares table, POST/DELETE /api/strips/:id/share, publikong /s/:token na strip lang ang ipinapakita (walang pangalan o account). Random token, nababawi, hindi gumagana kapag nasa Trash o locked.

---


**Layunin:** Maibahagi ang strip sa iba nang hindi kailangan ng login, at pwedeng bawiin.

**Gawain**
- [ ] Table na `shares` (`id`, `strip_id`, `token` unique, `created_at`, `revoked_at` nullable).
- [ ] `POST /api/strips/:id/share`: gumawa ng random na token (hindi ang ID).
- [ ] `DELETE /api/strips/:id/share`: bawiin ang link (itakda ang `revoked_at`).
- [ ] Public na share page `/s/:token`: ang strip lang, walang login, walang gallery.
- [ ] Hindi gumagana ang revoked na token, at hindi ito nagpapakita ng sensitibong impormasyon.
- [ ] Kung kailangan ng login para makita (Q2 sa Phase 0), i-adjust ang route.

**Deliverable:** Makakagawa at makakabawi ng share link, at gumagana ang public page sa ibang device.

**Depende sa:** Phase 5.
