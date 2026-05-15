# Memory Banks: Task Board Lab Navigation Guide

Welcome! This directory contains **persistent knowledge** about the Task Board Lab project. Use this guide to quickly find context you need when working on specifications, code, or design decisions.

---

## 📍 Quick Navigation

### 🏗️ [Architecture](./architecture/)
**System design, technology decisions, deployment strategy**

- `overview.md` — High-level system architecture, component relationships, data flow
- Technology stack reference
- Deployment targets and environments
- Integration points and dependencies

→ **Use when:** Understanding system structure, making technical decisions, reviewing component design

---

### 📋 [Conventions](./conventions/)
**Coding standards, patterns, quality expectations**

- `coding-standards.md` — TypeScript, React, CSS naming conventions, file organization
- Testing patterns and coverage requirements
- Code review criteria
- Performance and accessibility standards

→ **Use when:** Writing code, reviewing PRs, establishing quality baseline

---

### 🎯 [Domain](./domain/)
**Business context, personas, terminology, rules**

- `glossary.md` — Task Board terms (Column, Card, Status, etc.)
- User personas and workflows
- Business rules and constraints
- Domain-specific validation rules

→ **Use when:** Understanding feature requirements, writing acceptance criteria, talking to stakeholders

---

### 🔄 [Workflows](./workflows/)
**Development, review, and deployment processes**

- `development-process.md` — How specs are written, how code is built, story lifecycle
- Sprint ceremonies and review gates
- Release and deployment procedures
- Issue triage and prioritization

→ **Use when:** Planning work, managing task transitions, coordinating team activities

---

### 👥 [Roles](./roles/)
**Role-specific context and responsibilities** *(files to be created as needed)*

Suggested files:
- `developer.md` — Implementation checklists, tool setup, debugging tips
- `qa-tester.md` — Test scenarios, acceptance criteria interpretation, reporting
- `pm-stakeholder.md` — Stakeholder updates, scope decisions, metrics tracking

→ **Use when:** Understanding expectations for your role, setting up a new team member

---

## 🎓 For AI Assistants

**Before starting ANY task:**

1. **Check [AGENTS.md](../AGENTS.md)** in the repo root — this is your primary configuration
2. **Skim this README** to understand what context is available
3. **Read relevant sections** based on your task type:
   - Writing a spec? → Check **Domain** + **Conventions**
   - Implementing a story? → Check **Conventions** + **Architecture**
   - Reviewing code? → Check **Conventions** + **Domain**
   - Setting up environment? → Check **Workflows** + **Architecture**

---

## 📂 File Organization

Each memory bank follows this pattern:

```
memory-banks/
├── README.md                    ← You are here
├── architecture/
│   └── overview.md              ← System design
├── conventions/
│   └── coding-standards.md      ← Code quality rules
├── domain/
│   └── glossary.md              ← Business terms
├── workflows/
│   └── development-process.md   ← How we work
└── roles/
    ├── developer.md             ← (To be created)
    ├── qa-tester.md             ← (To be created)
    └── pm-stakeholder.md        ← (To be created)
```

---

## ✅ How to Use This Guide

**I'm starting a new task:**
- Read [AGENTS.md](../AGENTS.md) first (primary source)
- Skim the relevant section here
- Go deep into specific `.md` files as needed

**I'm stuck on something:**
- Check the **Domain** section for terminology or business rules
- Check **Conventions** for code patterns or standards
- Check **Architecture** for system design decisions

**I need to update something:**
- Edit the relevant `.md` file in this directory
- Keep updates **factual and concise**
- Link back to specs or code when applicable

---

## 🔗 Related Resources

- **Specs:** See `../specs/` for PRDs, Epics, Stories, and ADRs
- **Primary Config:** See `../AGENTS.md` for tech stack, file organization, testing requirements
- **Source Code:** See `../src/` for implementation

---

## 📝 Notes for Maintainers

- This memory bank is **living documentation** — update it as conventions change
- Link to actual spec files when documenting decisions
- Keep language **clear and accessible** for both humans and AI assistants
- Avoid duplication with `../AGENTS.md` — reference it instead
- Each section should have a **clear purpose statement** at the top

---

**Last Updated:** May 2026  
**Maintained by:** Task Board Lab Team  
**Format:** Markdown + cross-references
