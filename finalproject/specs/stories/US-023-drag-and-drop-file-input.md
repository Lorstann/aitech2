# User Story: Drag-and-Drop File Input

**Story ID:** US-023  
**Epic:** EPIC-002 — Idea Submission & Submitter Tracking  
**Author:** InnovatEPAM Product Team  
**Created:** 2026-05-15  
**Status:** To Do  
**Sprint / Iteration:** Sprint 3

---

<!-- INVEST CHECKLIST
     - [x] Independent  — Depends on US-021 (FileDropZone component exists); drag-drop is an enhancement of that component.
     - [x] Negotiable   — Visual design of the drop zone and drag feedback is negotiable; core behaviour is fixed.
     - [x] Valuable     — Improves the submission UX by allowing files to be dragged directly onto the upload area.
     - [x] Estimable    — Enhancement to an existing component; scope is well understood.
     - [x] Small        — Adding drag event handlers to FileDropZone is achievable in < 1 developer-day.
     - [x] Testable     — Drag-over highlight and drop behaviour can be verified with synthetic drag events in tests.
-->

---

## 1. Story ID and Title

**US-023 — Drag-and-Drop File Input**

---

## 2. User Story

> As **Asel — The Idea Submitter**,  
> I want to drag files onto the upload area  
> so that I can attach files to my idea without opening the file picker.

---

## 3. Acceptance Criteria

- [ ] **AC-1:** Given a Submitter drags one or more files over the `FileDropZone` component, when the drag enters the zone, then the zone's border and background change to indicate it is ready to accept the drop (active/hover state).
- [ ] **AC-2:** Given a Submitter drops files onto the `FileDropZone`, when the drop event fires, then the dropped files are added to the selected-files list (up to the 5-file maximum) and each file's name appears in the file list.
- [ ] **AC-3:** Given a Submitter drops files when the list already contains 5 files, when the drop occurs, then additional files are ignored and an inline message states "Maximum 5 files already selected".

### Out of Scope for This Story
- Reordering files within the list — deferred.
- Previewing file content (thumbnail/image preview) — deferred.

---

## 4. Technical Notes

### Relevant Endpoints / Components
- `FileDropZone.tsx` — enhanced with `onDragEnter`, `onDragOver`, `onDragLeave`, `onDrop` handlers
- `isDragging` state controls the active CSS class (`ring-2 ring-primary-500 bg-primary-50`)
- Drop handler calls `event.preventDefault()` and merges `event.dataTransfer.files` into existing selection

### Edge Cases to Handle
- User drags non-file content (e.g., text from browser) → `dataTransfer.files.length === 0` → ignored gracefully
- Drag leaves zone boundary when moving over child elements → use `dragLeave` with `relatedTarget` check or CSS `pointer-events: none` on children

---

## 5. Estimation

**Story Points:** 2  
**Estimated Effort:** < 1 day  
**Confidence:** High  
**Sizing Notes:** Pure frontend enhancement to an existing component; no backend changes required.

---

## Definition of Done

- [ ] All acceptance criteria pass
- [ ] Code reviewed and approved by at least one peer
- [ ] Frontend tests: drag-over sets active state, drop adds files, max-5 guard on drop
- [ ] No new ESLint errors introduced

---

## Revision History
