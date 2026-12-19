# Phase 7: Output, download, PDF, GIF, at QR

**Nasaan ako:** [Kabuuang plano](../../buildingPhase.md) > phase-07-output

**Status:** Tapos sa code at browser test. Download image (PNG), print-ready PDF (4x6 in, dalawang kopya), animated GIF na gawa sa browser, at QR code ng share link. Lahat ay nangangailangan ng login (D17). Walang boomerang; GIF na umiikot sa mga napiling kuha ang ginawa.

---


**Layunin:** Lahat ng paraan ng pag-labas ng strip ay gumagana.

**Gawain**
- [ ] Download bilang image.
- [ ] PDF na print-ready: dalawang magkaparehong strip sa isang 4x6 na sheet.
- [ ] GIF o boomerang na gawa sa mga frame ng session, sa browser (hindi sa server). I-save sa `gif` column.
- [ ] QR code para sa share link (ginawa sa frontend mula sa link).

**Deliverable:** Makakapag-download ng image at PDF, makakakuha ng GIF, at may QR code na nagbubukas ng strip.

**Depende sa:** Phase 5.

**Paalala sa storage:** Ang GIF ay dagdag na 1 hanggang 3 MB bawat strip. Sakop na ito ng limit na 5 MB sa ProjScopev2, kaya i-check ang laki bago i-save.
