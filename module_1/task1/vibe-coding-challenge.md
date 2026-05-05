# Vibe Coding Challenge: Build a Task Board

**Duration:** 35 minutes
**Goal:** Experience vibe coding firsthand before learning spec-driven approaches

---

## The Challenge

You have **30 minutes** to build a working task board using ONLY AI chat.

**No planning. No specs. Just you and AI.**

---

## Your Project Brief

> **Personal Task Board**
>
> A React web application with:
> - Kanban board (To Do / In Progress / Done columns)
> - Create, edit, delete tasks
> - Drag and drop between columns
> - Data saved to browser localStorage
> - Keyboard shortcuts (n = new task)
>
> **Tech:** React + Vite + TypeScript, runs in browser, no backend

---

## Rules

1. **No specs** - Don't write a PRD, don't plan, just ask AI to build
2. **No code yourself** - AI writes ALL the code
3. **Chat only** - Just describe what you want in natural language
4. **Try to run it** - Actually attempt `npm run dev` and see what happens

---

## Go! (30 minutes)

### Step 1: Setup (1 min)
1. Create an empty folder called `task-board`
2. Open it in VS Code
3. Open your AI assistant (GitHub Copilot Chat, Cursor, etc.)

> **That's it!** No `npm install`, no templates. AI will create all the project files for you.

### Step 2: Start Prompting (24 min)

Tell AI to build your project from scratch — including all setup.

**Example starting prompts (pick one or make your own):**
- "Build me a React kanban task board with three columns using TypeScript and Vite. Set up the entire project from scratch."
- "Create a task management app with drag and drop using React, TypeScript, and Vite. Initialize everything needed."
- "I need a todo app with To Do, In Progress, and Done columns. Use React + TypeScript + Vite. Start from zero."

Keep prompting until you have something you can run.

### Step 3: Try to Run It (5 min)

Ask AI how to install dependencies and run the project, or follow the instructions it already gave you. Typically:
```bash
npm install
npm run dev
```

Open the browser. What happens?

---

## Stop! Reflection Time (5 minutes)

**Answer these honestly:**

### 1. Does it work?
- [x] Yes, fully functional
- [ ] Partially - some features work
- [ ] No - errors or blank screen
- [ ] Didn't get to running it

### 2. What's missing or broken?

| Feature | Working? | Notes |
|---------|----------|-------|
| Three columns display | Yes | |
| Can create tasks | Yes | After first prompt it didnt work, but after the second prompt it fixed the issue |
| Can drag between columns | Yes | |
| Data persists on refresh | No | No it doesnt persist, AI says I added but when I refresh data is gone |
| Keyboard shortcuts | No | I started late so I couldnt prompt it |

### 3. How many times did you re-explain context?
- [ ] 0-2 times (AI got it)
- [x] 3-5 times (had to clarify)
- [ ] 6+ times (constant re-explaining)
- [ ] Lost count

### 4. What did AI assume (that you didn't specify)?
```
- Tech decisions: It asks whether use html/css/js or react. I choose react
- Component structure: __________________
- Styling approach: _____________________
- State management: _____________________
- Data format: __________________________
```

### 5. Would you ship this?
- [x] Yes, production ready
- [ ] Maybe, with significant cleanup
- [ ] No, too many issues
- [ ] Definitely not

### 6. Biggest frustrations?
```
1. ___________________________________
2. ___________________________________
3. ___________________________________
```

---

## Group Discussion (if time allows)

**Share with your neighbor:**
1. What was your experience?
2. What went wrong (or right)?
3. What would have helped?

**Common themes to look for:**
- "AI kept forgetting what I asked for"
- "I had to re-explain the context multiple times"
- "It made assumptions I didn't want"
- "It's close but needs a lot of fixing"
- "I don't know if all the edge cases work"

---

## The Point

This is **vibe coding** - the way most people use AI today.

**Problems you likely experienced:**
1. **Context loss** - AI forgets earlier requirements
2. **Hidden assumptions** - AI decides things you didn't specify
3. **Unknown completeness** - Is it done? Does it handle edge cases?
4. **Untestable** - How do you verify it works?
5. **Not handoffable** - Could someone else pick this up?

**Coming up:** In Module 02, you'll build this SAME task board using specs (PRD → Epic → Story). Then you can compare:
- How long did it take?
- How complete is it?
- How confident are you?
- Could you hand it off to someone else?

---

## Keep Your Code!

**Don't delete this project.** You'll compare it to your spec-driven version in Module 02.

Save it as: `task-board-vibe/`

---

**End of Challenge**

*Remember: This isn't about "AI is bad" - it's about "there's a better way."*
