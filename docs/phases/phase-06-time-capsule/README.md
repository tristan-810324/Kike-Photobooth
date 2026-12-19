# Phase 6: Time capsule at likod ng strip

**Nasaan ako:** [Kabuuang plano](../../buildingPhase.md) > phase-06-time-capsule

**Status:** Tapos sa code at test. Ang database clock ang nagpapasya kung locked (hindi ang device date). Habang locked, walang caption, note, o imahe na ibinabalik ng server (403). Sa gallery, may lock card at bilang ng araw. Ang likod ng strip (note, kanta, lugar) ay may flip view. Wala pang blurred thumbnail; lock card ang ginamit.

---


**Layunin:** May dahilan para bumalik. Naka-lock ang strip hanggang sa petsa, at may note sa likod.

**Gawain**
- [ ] Column na `unlock_at` (nullable) at `back_note` (nullable) sa `strips`.
- [ ] Ang server ang nagpapasya kung naka-lock pa. Hindi ibabalik ang image kung hindi pa dumarating ang `unlock_at`.
- [ ] Sa gallery: blurred na thumbnail at countdown para sa naka-lock na strip.
- [ ] Pag-setup ng time capsule sa editor, may pagpili ng petsa.
- [ ] Likod ng strip: i-flip animation, at note, kanta, at lugar. (Kung kulang ang oras, pwedeng ilipat sa Bersyon 2 ayon sa scope.)

**Deliverable:** Hindi makikita ng server o ng frontend ang image ng naka-lock na strip, at may gumaganang likod ng strip.

**Depende sa:** Phase 5.

**Paalala sa seguridad:** Ang pagbabago ng petsa sa device ay hindi dapat makapagbukas ng strip. Subukan ito mismo.
