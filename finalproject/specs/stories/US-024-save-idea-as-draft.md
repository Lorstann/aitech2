# User Story: Save Idea as Draft

**Story ID:** US-024  
**Epic:** EPIC-002 — Idea Submission & Tracking  
**Author:** InnovatEPAM Product Team  
**Created:** 2026-05-15  
**Status:** To Do  
**Sprint / Iteration:** Sprint 4

---

## 1. Story ID and Title

**US-024 — Save Idea as Draft**

---

## 2. User Story

> As **Asel — The Idea Submitter**,  
> I want to save a partially completed idea as a draft  
> so that I can return and finish it later without losing my work.

---

## 3. Acceptance Criteria

- [ ] **AC-1:** Given a submitter is on the Submit Idea form, when they click "Save Draft" with title and a category selected (all other fields blank), then the idea is saved with status "draft" and the submitter is redirected to their My Ideas page.
- [ ] **AC-2:** Given a submitter saves a draft, when an evaluator or admin browses the idea list, then the draft does not appear in their queue.
- [ ] **AC-3:** Given a submitter saves a draft with one or more attachments, when the draft is saved, then the attached files are preserved and associated with the draft.
- [ ] **AC-4:** Given the Save Draft action fails due to a server error, when the error is returned, then the form fields and attached files remain intact so the submitter can retry without re-entering data.

### Out of Scope for This Story
- Editing or deleting a saved draft — covered by US-025 and US-026.
- Transitioning a draft to "submitted" from the new-idea form — covered by the existing Submit button and US-026.

---

## 4. Technical Notes

### Relevant Endpoints / Components
- `POST /ideas` (modified) — add optional `intent: "draft" | "submit"` form field; default `"submit"`
- `frontend/src/pages/submitter/IdeaForm.tsx` — add "Save Draft" button; `intent` state
- `frontend/src/api/ideas.ts` — add `intent` to `IdeaCreatePayload`; add `updated_at` to `IdeaListItem` and `IdeaDetail`

### Data / Schema Considerations
- `Idea.status` extended to accept `"draft"` as a valid value (service-layer change only; no DDL change).
- New `updated_at: Mapped[datetime | None]` column added via Alembic migration (T005).
- When `intent="draft"`: description, expected_impact, and extra_fields are optional; `updated_at` is set.

### Security Notes
- Drafts are excluded from admin `GET /ideas` and all evaluator listing queries via a hardcoded `Idea.status != "draft"` filter (FR-003).
- Only the owning submitter may view, edit, or delete their drafts (enforced in PATCH/DELETE endpoints, covered by US-026).
