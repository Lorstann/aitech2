# PRD: [PROJECT NAME]

> **Status:** [Draft | In Review | Approved | Deprecated]
> **Author:** [NAME]
> **Last Updated:** [YYYY-MM-DD]
> **Version:** [1.0]

---

## 1. Overview

### 1.1 Purpose

[2–3 sentences describing what this product/feature is and why it exists. Keep it high-level.]

### 1.2 Problem Statement

[Describe the current state and the specific pain points being addressed. Quantify where possible.]

**Current state:**
[What is happening today that is problematic?]

**Specific pain points:**
- [Pain point 1 — quantified if possible, e.g., "40% of requests go unanswered"]
- [Pain point 2]
- [Pain point 3]

**Impact:**
[Why does this problem matter to the business and/or users?]

### 1.3 Goals

**Qualitative Goals** (what we want to achieve):
- [Goal 1 — e.g., "Centralize feedback collection"]
- [Goal 2]
- [Goal 3]

**Success Metrics** (how we measure achievement — see Section 6 for full detail):
- [Metric 1 — e.g., "90% of submissions via system within 3 months"]
- [Metric 2]
- [Metric 3]

---

## 2. User Personas

### Persona 1: [PERSONA NAME]

| Attribute | Detail |
|-----------|--------|
| **Role** | [Job title or user type] |
| **Usage frequency** | [e.g., Daily, Weekly] |
| **Technical level** | [Low / Medium / High] |
| **Primary goal** | [What they want to accomplish] |
| **Key pain point** | [What frustrates them today] |

### Persona 2: [PERSONA NAME]

| Attribute | Detail |
|-----------|--------|
| **Role** | [Job title or user type] |
| **Usage frequency** | [e.g., Daily, Weekly] |
| **Technical level** | [Low / Medium / High] |
| **Primary goal** | [What they want to accomplish] |
| **Key pain point** | [What frustrates them today] |

> Add more personas as needed.

---

## 3. Use Cases

> Each use case describes an end-to-end scenario from the user's perspective.

### UC-01: [USE CASE TITLE]

- **Actor:** [Persona name]
- **Precondition:** [What must be true before this scenario starts]
- **Main flow:**
  1. [Step 1]
  2. [Step 2]
  3. [Step 3]
- **Postcondition:** [What is true after the scenario completes successfully]
- **Alternative flows:**
  - [Edge case or error condition and how the system handles it]

### UC-02: [USE CASE TITLE]

- **Actor:** [Persona name]
- **Precondition:** [What must be true before this scenario starts]
- **Main flow:**
  1. [Step 1]
  2. [Step 2]
  3. [Step 3]
- **Postcondition:** [What is true after the scenario completes successfully]
- **Alternative flows:**
  - [Edge case or error condition and how the system handles it]

> Add more use cases as needed.

---

## 4. Functional Requirements

> Requirements must be testable. Avoid vague language like "works correctly" or "good UX".
> Format: **FR-[NUMBER]** — [Actor/System] SHALL [action] [condition/constraint].

### 4.1 [FEATURE AREA 1]

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-01 | [System] SHALL [do X] when [condition Y] | Must Have |
| FR-02 | [System] SHALL [do X] within [measurable constraint] | Must Have |
| FR-03 | [System] SHALL [do X] so that [user benefit] | Should Have |

### 4.2 [FEATURE AREA 2]

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-04 | [System] SHALL [do X] when [condition Y] | Must Have |
| FR-05 | [System] SHALL [do X] within [measurable constraint] | Should Have |
| FR-06 | [System] SHALL [do X] so that [user benefit] | Nice to Have |

> **Priority scale:**
> - **Must Have** — Required for launch; blocking without it
> - **Should Have** — High value; include if feasible
> - **Nice to Have** — Low priority; defer to future iteration

---

## 5. Non-Functional Requirements

### 5.1 Performance

| ID | Requirement | Threshold |
|----|-------------|-----------|
| NFR-01 | Page load time (initial) | < [X] seconds under [Y] concurrent users |
| NFR-02 | API response time (p95) | < [X] ms |
| NFR-03 | System uptime / availability | ≥ [X]% per month |

### 5.2 Security

| ID | Requirement | Detail |
|----|-------------|--------|
| NFR-04 | Authentication | [e.g., All endpoints require JWT authentication] |
| NFR-05 | Authorization | [e.g., Role-based access: Admin, Editor, Viewer] |
| NFR-06 | Data encryption | [e.g., All data encrypted in transit (TLS 1.2+) and at rest (AES-256)] |
| NFR-07 | Input validation | [e.g., All user inputs sanitized to prevent XSS and SQL injection] |

### 5.3 Scalability

| ID | Requirement | Detail |
|----|-------------|--------|
| NFR-08 | Horizontal scaling | [e.g., System must support auto-scaling up to X instances] |
| NFR-09 | Data volume | [e.g., Must handle up to X records without performance degradation] |

### 5.4 Accessibility

| ID | Requirement | Standard |
|----|-------------|----------|
| NFR-10 | UI accessibility compliance | [e.g., WCAG 2.1 Level AA] |
| NFR-11 | Keyboard navigation | [e.g., All interactive elements navigable via keyboard] |

### 5.5 Compatibility

| ID | Requirement | Detail |
|----|-------------|--------|
| NFR-12 | Browser support | [e.g., Latest 2 versions of Chrome, Firefox, Safari, Edge] |
| NFR-13 | Mobile responsiveness | [e.g., Fully functional on viewports ≥ 320px wide] |

---

## 6. Success Metrics

> Metrics must be SMART: Specific, Measurable, Achievable, Relevant, Time-bound.

| Metric | Baseline | Target | Timeline | Measurement Method |
|--------|----------|--------|----------|--------------------|
| [Metric 1 — e.g., "% of users completing onboarding"] | [Current value or "N/A"] | [Target value] | [e.g., 3 months post-launch] | [e.g., Analytics event tracking] |
| [Metric 2] | [Current value] | [Target value] | [Timeline] | [Method] |
| [Metric 3] | [Current value] | [Target value] | [Timeline] | [Method] |

---

## 7. Scope

### 7.1 In Scope (MVP)

> What will be built and delivered in this release.

- ✅ [Feature or capability 1]
- ✅ [Feature or capability 2]
- ✅ [Feature or capability 3]
- ✅ [Feature or capability 4]

### 7.2 Out of Scope

> What is explicitly excluded. Prevents scope creep and sets stakeholder expectations.

- ❌ [Excluded feature 1] — [Brief reason, e.g., "deferred to v2"]
- ❌ [Excluded feature 2] — [Brief reason]
- ❌ [Excluded feature 3] — [Brief reason]

### 7.3 Future Considerations

> Capabilities that may be explored in later iterations.

- 🔮 [Future idea 1]
- 🔮 [Future idea 2]
- 🔮 [Future idea 3]

---

## 8. Assumptions

> Non-testable assumptions that this PRD is built upon. Must be validated before development starts.

- [ ] [Assumption 1 — e.g., "Users have stable internet connectivity"]
- [ ] [Assumption 2 — e.g., "Third-party API X will remain available and free-tier sufficient"]
- [ ] [Assumption 3]

---

## 9. Constraints

> Known limitations affecting design or implementation decisions.

- **Technical:** [e.g., Must integrate with existing legacy system Y via REST API]
- **Timeline:** [e.g., Must be production-ready by YYYY-MM-DD]
- **Budget:** [e.g., Infrastructure cost must not exceed $X/month]
- **Regulatory:** [e.g., Must comply with GDPR for EU users]

---

## 10. Dependencies

> External systems, teams, or decisions that must be resolved before or during development.

| Dependency | Owner | Status | Due Date |
|------------|-------|--------|----------|
| [e.g., Design system / UI kit finalized] | [Team/Person] | [Pending / In Progress / Done] | [YYYY-MM-DD] |
| [e.g., Backend API contract agreed] | [Team/Person] | [Status] | [YYYY-MM-DD] |
| [e.g., Legal approval for data collection] | [Team/Person] | [Status] | [YYYY-MM-DD] |

---

## 11. Risks

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|------------|
| [e.g., Third-party service outage] | Medium | High | [e.g., Implement fallback / circuit breaker] |
| [e.g., Scope creep during development] | High | Medium | [e.g., Weekly scope review against this PRD] |
| [e.g., Insufficient user research] | Low | High | [e.g., Run 5 user interviews before implementation] |

---

## Appendix

### Glossary

| Term | Definition |
|------|------------|
| [Term 1] | [Definition] |
| [Term 2] | [Definition] |

### References

- [Link or document name 1]
- [Link or document name 2]
