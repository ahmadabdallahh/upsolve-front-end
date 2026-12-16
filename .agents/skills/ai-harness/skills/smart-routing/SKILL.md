---
name: smart-routing
description: Logic for skill selection and token budget management.
metadata:
  type: project
---

# Smart Skill Routing

Maintain context window health by filtering the environment.

## Logic Flow
1. **Discovery:** `ls skills/`
2. **Analysis:** Read only the `description` line from each candidate.
3. **Selection:**
   - **Frontend task?** Load `frontend-polish`.
   - **Commit time?** Load `atomic-commit`.
   - **Bug fix/Refactor?** Load `fast-verify`.
4. **Token Budget:**
   - If session > 20 turns, switch to **Caveman Mode** (concise output).
   - If a file is > 500 lines, use `sed` to read specific functions only.

**Goal:** Keep the "Instruction Context" under 15% of the total window.
