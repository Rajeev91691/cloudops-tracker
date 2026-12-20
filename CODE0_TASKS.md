# Code0 VS Code Extension — Real Development Task Checklist

Use the **Code0 VS Code extension** (`frigga.code0`, already installed in your VS Code) to genuinely perform **3–5 tasks** below. As you finish each one, record what Code0 actually produced, what you independently verified (and changed if needed), and the final outcome in the **AI Development Experience (Code0)** table in `README.md`.

> **Important:** The assessment explicitly evaluates honest Code0 usage (15%) and your ability to explain every component (5%). Don't copy placeholders—record only what you actually ran and verified.

---

## Task 1 — Codebase Understanding & Dependency Trace
Open `server/src/utils/statusSync.js` and `server/src/controllers/incidentController.js` in VS Code and ask Code0:
> "Trace what happens to a Service's status when an incident is created, reassigned to a different service, resolved, or deleted. Identify any race conditions or edge cases (such as `Maintenance` mode)."

**Independently verify:**
- Check whether reassigning an incident updates **both** the old and new service (lines in `updateIncident`).
- Confirm what happens if a service is in `Maintenance` and a `P1` incident opens and later resolves.

---

## Task 2 — Feature Development: Export Filtered Incidents to CSV
Open `client/src/pages/IncidentsPage.jsx` and `client/src/utils/format.js` and ask Code0:
> "Add an 'Export CSV' button to IncidentsPage that exports the currently filtered incidents with columns Code, Title, Service, Severity, Status, Assignee, Started At, and MTTR (minutes), properly escaping commas, quotes, and newlines."

**Independently verify:**
- Check formula injection handling (values starting with `=`, `+`, `-`, `@`) or CSV quoting.
- Test clicking **Export CSV** with a title containing a comma and verify it opens cleanly in Excel/VS Code.
- Run `npm run build` to ensure zero build errors.

---

## Task 3 — Validation & Error-Handling Audit
Open `server/src/validators/incidentValidator.js` and `server/src/middleware/errorHandler.js` and ask Code0:
> "Review these files for edge cases around invalid query parameters, malformed JSON payloads, empty PATCH bodies, and NoSQL operator injection. Suggest concise fixes if any gaps exist."

**Independently verify:**
- Confirm invalid `page=-1` or `limit=1000` returns `400`.
- Confirm `PATCH /api/incidents/:id` with `{}` returns `400`.
- Confirm `NODE_ENV=production` hides stack traces on 500 errors.

---

## Task 4 — Automated Testing Expansion
Open `server/tests/api.test.js` and ask Code0:
> "Add two integration tests: (1) reopening a resolved incident clears `resolvedAt` and `resolutionMinutes` and downgrades the service status again, and (2) reassigning an open incident from Service A to Service B restores Service A to `Operational` and downgrades Service B."

**Independently verify:**
- Run `npm test` and confirm all tests pass.
- Inspect assertions to ensure the tests genuinely verify MongoDB state (not just HTTP 200).

---

## Before Sending Your Submission Email
1. Put your MongoDB Atlas URI in `server/.env` (never commit `.env`), run `npm run seed`, and launch `npm run dev`.
2. Capture 3–4 screenshots (Overview, Incidents + Timeline Drawer, Services, Public Status) into `docs/screenshots/` and embed them in `README.md`.
3. Update the **AI Development Experience (Code0)** table in `README.md` with your real findings from Tasks 1–4.
4. Commit and push to GitHub (`git add . && git commit -m "docs: add Code0 experience and screenshots" && git push`).
5. Reply to Arushi Sharma (`career@frigga.cloud`) with your public GitHub repo URL.
