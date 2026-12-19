# Phase 5: Save at gallery

**Nasaan ako:** [Kabuuang plano](../../buildingPhase.md) > phase-05-save-gallery

**Status:** Tapos sa code, API test (8 pasado), at browser test. Migration 002, /api/strips (save, list, detalye, delete, restore, delete forever), 5 MB limit, 200 strips kada user (atomic), My strips page na may Trash tab, at daily job na nagbubura ng trash na lampas 30 araw.

---


**Layunin:** Maisave ang strip sa PostgreSQL at makita ito sa gallery.

**Backend**
- [ ] Database: `strips` table (`id`, `user_id`, `image` bytea, `gif` bytea nullable, `photo_count`, `caption`, `layout`, `frame_id`, `created_at`).
- [ ] `POST /api/strips`: tanggapin ang image (naka-compress na JPEG), tanggihan kung lampas sa 5 MB.
- [ ] `GET /api/strips`: listahan ng strip ng user (walang image sa listahan para mabilis).
- [ ] `GET /api/strips/:id`: isang strip na may image, at tiyakin na sa user lang ito.
- [ ] `DELETE /api/strips/:id`: burahin, ayon sa desisyon sa Phase 0 (hard delete o trash).

**Frontend**
- [ ] I-compress ang JPEG sa browser bago i-upload.
- [ ] Button na Save, na may loading state at error message.
- [ ] Gallery page: listahan ng strip na may thumbnail, at pagbubukas ng isa.
- [ ] Delete na may kumpirmasyon.

**Deliverable:** Makakapag-save ng strip, makikita ito sa gallery pagkatapos mag-refresh, at mabubura ito.

**Depende sa:** Phase 1 (login), Phase 4 (editor).
