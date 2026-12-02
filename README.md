# NPG Prototype Build Planner — fictional demo

A small static planner owned by **JingChenRode**. All projects, tasks, assignees, notes and sample dates are fictional. No Asana records or confidential company information are included.

## Try the demo

Published address: https://jingchenrode.github.io/npg-build-planner-demo/

- Monthly calendar with inclusive multi-day schedules and a list view.
- Add, edit, reschedule and delete tasks; Undo for deletion and sample restoration.
- Fictional assignees plus Unassigned; priority 1–10 (1 is highest).
- Progress: Not started, In progress, Blocked, Completed.
- Delivery status: On track, At risk, Off track, Done. Completed and Done stay aligned in the editor.
- Search, assignee/status filters and list sorting; monthly overview and upcoming tasks.
- Browser localStorage persistence, cross-tab updates and warnings for unavailable or unreadable storage.
- Keyboard-accessible forms, semantic buttons, responsive layout and scrollable calendar on small screens.

## What is public and what is local?

The repository and GitHub Pages website are **public**. Anyone can view the source and fictional sample data.

Your edits are saved only to localStorage for this site address in your current browser profile. The application does not upload them. Another browser or device gets its own independent schedule. Clearing site data removes saved edits; private browsing or disabled storage can prevent persistence. Other tabs on the same browser and origin may share the saved schedule.

There is **no real authentication, shared database, backend, analytics, Asana connection or external dependency**. The fictional assignee list does not represent real accounts. This is not a production team planning system. Use fictional data when trying it.

## Run locally

No installation or build is needed. Serve this directory with any static web server, for example:

```sh
python -m http.server 4173 --bind 127.0.0.1
```

Open http://127.0.0.1:4173/ . You can also open `index.html` directly, although storage behavior for file URLs varies between browsers.

## Checks

```sh
node --check app.js
node --test planner.test.cjs
```

The tests cover valid and invalid date ranges, leap years, month boundaries, task filtering and priority ordering, and stored-data round trips including an intentionally empty schedule.

## GitHub Pages

Publish from `main` / `(root)` in repository Settings → Pages. `.nojekyll` makes this a plain static site. There are no build secrets or service credentials to configure.

Sample tasks are generated in the visitor's current local calendar month on first load or when restoring the demo. Existing saved dates do not move automatically.
