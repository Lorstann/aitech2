# ADR-[NUMBER]: [TITLE]

> **Status:** [Proposed | Accepted | Superseded | Deprecated | Rejected]
> **Author:** [NAME]
> **Date:** [YYYY-MM-DD]
> **Last Updated:** [YYYY-MM-DD]
> **Superseded by:** [ADR-XXX: Title — or "N/A"]
> **Supersedes:** [ADR-XXX: Title — or "N/A"]

---

## 1. Context

<!-- Describe the situation that requires a decision.
     Answer:
       - What problem are we trying to solve?
       - What forces or constraints are at play? (technical, timeline, team, business)
       - What is the current state that makes this decision necessary?
     Keep this factual and neutral — do not justify the decision here.

     Bad:  "We need a database."
     Good: "The app currently stores task data in component state, which is lost on page refresh.
            We need a persistence strategy that works client-side only (no backend), survives
            page reloads, and does not require user authentication." -->

[Describe the problem, forces, and constraints that make this decision necessary. Be specific and
quantify where possible — e.g., "feature X requires persisting ~50 KB of JSON" is more useful than
"we need to store some data".]

### Forces

<!-- Bullet the competing pressures that shaped the decision space. -->

- [Force 1 — e.g., "No backend available; must be a client-side solution"]
- [Force 2 — e.g., "Data must survive page refreshes and browser restarts"]
- [Force 3 — e.g., "Team has no prior experience with IndexedDB"]
- [Force 4 — e.g., "Estimated data size < 5 MB per user — well within localStorage quota"]

---

## 2. Decision

<!-- State the decision clearly and specifically.
     Rules:
       - Name the specific technology, pattern, or approach chosen
       - Specify version numbers where relevant
       - Outline the implementation approach (not just the choice)
       - Be actionable: a developer reading this should know exactly what to do

     Bad:  "We will use browser storage."
     Good: "We will use the Web Storage API (localStorage) as the sole persistence layer,
            accessed exclusively through src/services/storage.ts." -->

We will [specific decision — technology/pattern/approach chosen].

### Implementation Approach

<!-- How will this decision be implemented? Give enough detail that a new developer
     can follow the convention without asking questions. -->

1. [Step or rule 1 — e.g., "All localStorage reads/writes are encapsulated in `src/services/storage.ts`"]
2. [Step or rule 2 — e.g., "Storage keys are string constants exported from `storage.ts` — never inline strings"]
3. [Step or rule 3 — e.g., "Data is serialized with `JSON.stringify` and deserialized with `JSON.parse` + type guards"]
4. [Add more as needed]

### Scope

<!-- Which parts of the codebase does this decision apply to? -->

- **Applies to:** [e.g., All client-side state that must persist across page reloads]
- **Does NOT apply to:** [e.g., Ephemeral UI state such as modal open/closed — use `useState`]

---

## 3. Consequences

<!-- Be honest about trade-offs. Every decision has them.
     List both positive outcomes and negative ones.
     Also list any risks introduced and any follow-up actions required. -->

### Positive

- ✅ [Benefit 1 — e.g., "Zero infrastructure cost; no server required"]
- ✅ [Benefit 2 — e.g., "Simple, well-understood API — low learning curve for the team"]
- ✅ [Benefit 3 — e.g., "Works offline by default"]

### Negative

- ⚠️ [Drawback 1 — e.g., "5–10 MB storage quota; unsuitable if data grows beyond this"]
- ⚠️ [Drawback 2 — e.g., "Data is device-specific — no sync across browsers/devices"]
- ⚠️ [Drawback 3 — e.g., "Synchronous API may block the main thread on large reads/writes"]

### Risks

- 🔴 [Risk 1 — e.g., "Storage quota exceeded by power users → handle gracefully with try/catch in storage.ts"]
- 🔴 [Risk 2 — e.g., "Schema changes in future iterations may break existing persisted data → document a migration strategy in a future ADR"]

### Follow-up Actions

<!-- Tasks or decisions that this ADR creates or depends on. -->

- [ ] [Action 1 — e.g., "Create `src/services/storage.ts` with typed get/set helpers before any feature uses persistence"]
- [ ] [Action 2 — e.g., "Document data schema and key names in `storage.ts` header comment"]
- [ ] [Action 3 — add or remove as needed]

---

## 4. Alternatives Considered

<!-- List every serious alternative that was evaluated.
     For each: state what it is, why it was considered, and why it was rejected.
     This section is critical — it shows due diligence and prevents re-litigating
     settled decisions ("why don't we just use X?"). -->

### Option A: [Name of alternative] ❌ Rejected

**Description:** [What is this option?]

**Why considered:** [What made it attractive?]

**Why rejected:** [Specific, objective reason — not just preference.
e.g., "Requires async API (IndexedDB), which adds complexity for a dataset that will
never exceed 1 MB. The added complexity is not justified at this scale."]

---

### Option B: [Name of alternative] ❌ Rejected

**Description:** [What is this option?]

**Why considered:** [What made it attractive?]

**Why rejected:** [Specific, objective reason]

---

### Option C: [Name of alternative] 🔄 Deferred

<!-- Use "Deferred" for options that are not rejected outright but are not adopted now.
     Explain conditions under which this option should be reconsidered. -->

**Description:** [What is this option?]

**Why considered:** [What made it attractive?]

**Why deferred:** [e.g., "Valid choice if data grows beyond 10 MB or multi-device sync is required.
Should be revisited if either condition arises — see Open Questions below."]

---

## 5. Compliance

<!-- How does this decision relate to specs, standards, and other ADRs?
     This section ensures the ADR is traceable and consistent with the rest of the architecture. -->

### Related PRD Requirements

| Requirement ID | Requirement Summary | How This ADR Satisfies It |
|----------------|--------------------|-----------------------------|
| [FR-XX / NFR-XX] | [Brief requirement text] | [How the decision meets the requirement] |
| [FR-XX / NFR-XX] | [Brief requirement text] | [How the decision meets the requirement] |

### Related ADRs

| ADR | Relationship |
|-----|-------------|
| [ADR-XXX: Title] | [e.g., "Upstream — this ADR depends on the tech stack decision made there"] |
| [ADR-XXX: Title] | [e.g., "Downstream — that ADR must respect the constraints set here"] |

### Coding Standards Impact

<!-- Does this decision introduce or change any coding conventions that must be reflected
     in AGENTS.md? If yes, list what needs to be updated. -->

- [ ] AGENTS.md updated to reflect this decision: [Yes / No / N/A]
- [e.g., "Added rule: All localStorage access goes through `src/services/storage.ts`"]

---

## 6. Open Questions

<!-- Unresolved questions that could affect this decision.
     An ADR with unresolved questions should stay in "Proposed" status until they are answered. -->

| # | Question | Owner | Due Date | Resolution |
|---|----------|-------|----------|------------|
| Q-01 | [e.g., Will the product ever require multi-device sync? Answer changes the storage strategy.] | [Name] | [YYYY-MM-DD] | [Pending] |
| Q-02 | [Add more as needed] | [Name] | [YYYY-MM-DD] | [Pending] |

---

## Notes & References

<!-- Links to supporting material: benchmarks, articles, prior art, Slack discussions. -->

- [e.g., MDN Web Docs — Web Storage API: https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API]
- [e.g., Related Slack thread: #architecture, YYYY-MM-DD]
- [e.g., Spike / research doc: link]
