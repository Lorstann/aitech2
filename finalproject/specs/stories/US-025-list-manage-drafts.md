# User Story: List and Manage Drafts

**Story ID:** US-025  
**Epic:** EPIC-002 — Idea Submission & Tracking  
**Author:** InnovatEPAM Product Team  
**Created:** 2026-05-15  
**Status:** To Do  
**Sprint / Iteration:** Sprint 4

---

## 1. Story ID and Title

**US-025 — List and Manage Drafts**

---

## 2. User Story

> As **Asel — The Idea Submitter**,  
> I want to see all my saved drafts in one place with the ability to edit or delete them  
> so that I can manage my work-in-progress ideas before submitting them.

---

## 3. Acceptance Criteria

- [ ] **AC-1:** Given a submitter has 2 saved drafts, when they view the My Ideas page, then both drafts are listed with a "Draft" badge, the draft title, and a last-modified date.
- [ ] **AC-2:** Given a submitter has a draft and some submitted ideas, when they view My Ideas, then a "Drafts" section appears above the submitted ideas list, containing only draft entries with Edit and Delete buttons.
- [ ] **AC-3:** Given a submitter clicks "Delete" on a draft, when a confirmation dialog appears and they confirm, then the draft and all its attachment files are permanently removed and no longer appear in the list. If they cancel the dialog, the draft is unchanged.
- [ ] **AC-4:** Given a submitter has no drafts, when they view My Ideas, then an empty-state message ("No drafts") is shown in the drafts section.

### Out of Scope for This Story
- Editing the draft content — covered by US-026.
- Creating new drafts — covered by US-024.

---

## 4. Technical Notes

### Relevant Endpoints / Components
- `DELETE /ideas/{id}` (new) — owner check (403), draft-only guard (409), 204 on success
- `GET /ideas/mine` — already returns all statuses; frontend splits into drafts / submitted client-side
- `frontend/src/pages/submitter/Dashboard.tsx` — add Drafts section with AlertDialog delete confirmation
- `frontend/src/api/ideas.ts` — add `deleteDraft(id)` function; `updated_at` on `IdeaListItem`

### Data / Schema Considerations
- `IdeaListItem` Pydantic schema and TypeScript interface updated to include `updated_at: datetime | None`.
- Delete endpoint calls `idea_service.delete_idea()` which cascades to attachment files on disk.

### Security Notes
- `DELETE /ideas/{id}` returns 403 if `idea.submitter_id != current_user.id`.
- `DELETE /ideas/{id}` returns 409 if `idea.status != "draft"` (only drafts are deletable).
- `DELETE /ideas/{id}` returns 404 if idea does not exist (no information leakage about other users' ideas).
