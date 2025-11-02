 Task Management Dashboard

Stack: HTML, CSS, Bootstrap, JavaScript (ES6). No frameworks.

 Features implemented
- Create, view, update, delete tasks
- Tasks have: title, description, priority (High/Medium/Low), due date, status
- Data persisted in `localStorage` (key: `tasks_v1`)
- Drag-and-drop between columns (desktop). On mobile, each card shows a status dropdown.
- Edit via modal, delete with confirmation
- Search (title/description) and filter by priority
- Sorting by created, due date (asc/desc), priority
- Task counters for each column
- Dark mode toggle (persists across sessions)
- Toast notifications for user actions (3 seconds)
- Keyboard shortcuts:
  - `Ctrl/Cmd + N` — New task
  - `Ctrl/Cmd + Shift + D` — Toggle dark mode
  - `?` — Help (shortcuts)
- Responsive, mobile-first design with breakpoints at 480/768/1024 (Bootstrap)
- Accessibility: focus states, semantic roles, aria attributes

Known limitations
- No file upload or attachments (not required)
- Drag-and-drop uses HTML5 Drag and Drop — some older mobile browsers may not support it (mobile uses status select)
- No server-side persistence (localStorage only), so data is local to the browser and device

How to run
1. Place the files (`index.html`, `style.css`, `script.js`, `README.md`) in the same folder.
2. Open `index.html` in Chrome/Firefox/Safari.
3. Optionally deploy to GitHub Pages / Netlify by uploading these files.

 Time breakdown (example)
- Core UI & layout: 2.5 hrs
- Task data model & LocalStorage: 1 hr
- Drag-and-drop + mobile status fallback: 1.5 hrs
- Modal edit/create & validation: 1 hr
- Search/filter/sort & counters: 1 hr
- Dark mode & persistence: 0.5 hr
- Toasts & keyboard shortcuts: 0.5 hr
- Responsive tweaks & accessibility: 1 hr
- README & polishing: 0.5 hr
Total ~10.5 hours

Notes for reviewers
- Code is organized into separate files; JS is wrapped in an IIFE to avoid global variables.
- Comments in the JS file explain main functions and design choices.
- For extended features (bonus): export/import JSON, tags/categories, charts can be added.

---

Good luck with submissions — if you'd like, I can:
- Convert this into a GitHub project structure,
- Create a short screen-recording script checklist you can use to record 2–3 minute demo,
- Add bonus features (export/import JSON, tags, undo stack).

Which of those would you like next?
