# CLAUDE.md — Scientific Calculator

This file provides guidance for AI assistants (Claude Code and others) working
in this repository. Read it before making any changes.

---

## Project Overview

A **vanilla JavaScript scientific calculator** that runs entirely in the browser
with no build tools, no bundler, and no dependencies.

**Features:**
- Basic arithmetic: `+`, `−`, `×`, `÷`, `%`
- Scientific functions: sin, cos, tan, √, ∛, log, ln, x², xʸ, |x|, ⌊x⌋, ⌈x⌉
- Constants: π, e
- Keyboard support (see [Keyboard Shortcuts](#keyboard-shortcuts))
- Calculation history with click-to-restore
- Responsive dark-themed UI

---

## File Structure

```
claude-testing/
├── index.html   # HTML structure; all buttons and layout
├── style.css    # CSS custom-properties-based dark theme, responsive grid
├── script.js    # All calculator logic, state, event handling
└── CLAUDE.md    # This file
```

There is **no build step**. Open `index.html` directly in a browser.

---

## How to Run

```bash
# Option 1: Open directly (no server needed for basic use)
open index.html         # macOS
xdg-open index.html     # Linux
start index.html        # Windows

# Option 2: Serve locally (avoids any file:// restrictions)
python3 -m http.server 8080
# then visit http://localhost:8080
```

---

## Architecture

### State (`script.js`)

All mutable state lives in a single object:

```js
const state = {
  expression: '',        // The expression being typed
  justCalculated: false, // True immediately after pressing =
  history: [],           // [{ expr, result }, ...]
};
```

### Key Functions

| Function | Purpose |
|----------|---------|
| `appendValue(val)` | Appends a token (digit/operator) to the expression |
| `applyScientific(fn)` | Wraps the current expression in a Math function |
| `calculate()` | Evaluates the expression, updates display, records history |
| `safeEval(expr)` | Evaluates the expression safely — see [Security](#security) |
| `updateDisplay()` | Syncs `state.expression` → DOM |
| `livePreview()` | Shows a live preview result while typing |
| `addToHistory(expr, result)` | Prepends to the history panel |
| `allClear()` | Resets all state |
| `backspace()` | Removes the last character from `state.expression` |
| `toggleSign()` | Wraps the expression in `-(...)` |

### Display Rendering Flow

```
User action (button click / keypress)
  → appendValue() / applyScientific()
    → state.expression updated
      → updateDisplay()   ← humanReadable() converts tokens to symbols
      → livePreview()     ← safeEval() shows running result

User presses =
  → calculate()
    → safeEval()
      → formatNumber()
        → addToHistory()
          → DOM update
```

---

## Security

### Expression Evaluator

The project uses `safeEval()` instead of raw `eval()` or `new Function(expr)`.

**How it works:**
1. Whitelisted `Math.*` identifiers are extracted and substituted via uppercase
   tokens (`SIN`, `COS`, etc.) before validation.
2. The remainder of the expression is checked against
   `/^[\d\s\+\-\*\/\%\(\)\.\^]*$/` — only digits, whitespace, operators, and
   parentheses are allowed.
3. If the pattern matches, the expression is evaluated inside a strict-mode
   `Function` with `Math` as the only accessible scope.

**This prevents:**
- Arbitrary code execution via crafted input
- Access to `window`, `document`, or any global
- Prototype pollution or side-effects

**Never bypass this:** Do not replace `safeEval` with raw `eval()` or unguarded
`new Function(expr)()` calls.

---

## Code Conventions

- **No frameworks** — keep it vanilla HTML/CSS/JS.
- **No build tools** — the project must work by opening `index.html` directly.
- **No external libraries** — do not add npm, CDN imports, or package.json.
- **CSS custom properties** — all theme colors are defined as `--variables` in
  `:root` in `style.css`. Do not hardcode colors elsewhere.
- **DOM IDs** — `expression`, `result`, `historyList` are the three key element
  IDs. Do not rename them without updating all JS references.
- **Function naming** — camelCase for all JS functions and variables.
- **No global state mutations outside `state`** — read from `state`, write
  through the helper functions.

---

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `0`–`9`, `.` | Append digit / decimal |
| `+`, `-`, `*` | Operators |
| `/` | Divide (browser default prevented) |
| `%` | Modulo |
| `^` | Power (`**`) |
| `(`, `)` | Parentheses |
| `Enter` or `=` | Calculate |
| `Escape` | All Clear |
| `Backspace` | Delete last character |
| `Delete` | Clear entry |

---

## Adding New Features

### Add a new scientific function

1. Add a `<button>` in `index.html` calling `applyScientific('myFn')`.
2. Add a case in the `if/else` block inside `applyScientific()` in `script.js`
   that builds the `Math.xxx(...)` string.
3. Add the `Math.xxx` replacement to the whitelist inside `safeEval()` (both the
   strip step and the re-introduce step).
4. Add a `humanReadable()` replacement so the display shows a nice symbol.

### Add a new theme color

1. Add a `--new-color` variable in `:root` in `style.css`.
2. Reference it via `var(--new-color)` in the relevant selector.
3. Do not hardcode hex/RGB values directly in selectors.

---

## Git Workflow

- **Branch naming:** AI-generated branches must start with `claude/`.
- **Commit style:** Use [Conventional Commits](https://www.conventionalcommits.org/):
  - `feat: add ...` for new features
  - `fix: correct ...` for bug fixes
  - `refactor: ...` for restructuring without behavior change
  - `docs: ...` for documentation-only changes
  - `style: ...` for CSS/formatting changes
- **Push command:** `git push -u origin <branch-name>`
- **GPG signing:** Commits in this repo are signed automatically via SSH key.
  Never pass `--no-verify` or `--no-gpg-sign`.

---

## What AI Assistants Should Avoid

- Do **not** introduce a build system (webpack, vite, rollup, etc.) unless the
  user explicitly requests it.
- Do **not** add `package.json` or npm dependencies without user approval.
- Do **not** replace `safeEval()` with raw `eval()`.
- Do **not** hardcode colors — use CSS custom properties.
- Do **not** rename the `expression`, `result`, or `historyList` element IDs
  without updating all corresponding JS references.
- Do **not** commit `.env` files or any credentials.
- Do **not** force-push without explicit user permission.
