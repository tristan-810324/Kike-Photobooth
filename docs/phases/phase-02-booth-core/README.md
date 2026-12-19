# Phase 2: Booth core, camera at pagkuha ng kuha

**Nasaan ako:** [Kabuuang plano](../../buildingPhase.md) > phase-02-booth-core

**Status:** Tapos sa code. Nasubok sa browser gamit ang fake camera (desktop at mobile). Hindi pa nasusubok sa totoong camera. Ang login gate ay inilipat na sa Save/Download/Share (D17).

---


**Layunin:** Gumagana ang camera, countdown, at pagkuha ng 8 shots sa browser. Wala pang save sa database.

**Gawain**
- [x] Kumuha ng camera gamit ang `getUserMedia`, at i-handle ang tanggi o walang camera (may malinaw na mensahe).
- [x] Live preview na may mirror effect.
- [x] Gumawa ng state machine para sa booth (idle, countdown, capture, review, pick, edit, save). Pwedeng `useReducer` o XState, ayon sa pinili natin sa Phase 0.
- [x] Countdown na 3-2-1 na may timer na pwedeng i-adjust (3, 5, o 10 segundo).
- [x] Pagkuha ng 8 shots (pwedeng 6 hanggang 10), at naka-store lang sa memory ng browser.
- [x] Pose guide (outline o silhouette) sa preview.
- [x] Pose prompts sa bawat shot ("yakap," "kunwari galit," "tawa nang malakas"), may toggle para patayin.
- [x] Auto-retake: kung hindi maganda ang kuha (hal. sobrang dilim o malabo), ulitin.
- [ ] Gumagana sa desktop at phone browser.
- [x] Walang login na kailangan para makapasok sa booth at editor (D17).
- [x] Ang strip ng bisitang walang login ay nasa memory lang. Kapag nag-redirect sa login, ise-save ito sa `sessionStorage` at ibabalik pagkatapos mag-sign in (D20). Mawawala ito kapag isinara ang tab.

**Deliverable:** Makakapag-shoot ng 8 kuha sa browser na may countdown at pose prompts, at maayos ang state transitions.

**Depende sa:** Phase 0. Pwedeng sabay sa Phase 1.

**Paalala:** Kailangan ng HTTPS sa deployment. Sa lokal na development, gumagana ang `localhost`.
