# Security review: Torn Honors & Medals Tracker

Last pass: 2026-12-29, against the 27-point `secure-by-default` standard.

**Scope:** a client-side Tampermonkey userscript (Vite build). No server, accounts, cookies, database, uploads or payments. Its only credential is the player's own Torn API key, and its network destination is `api.torn.com`.

| # | Check | Status | Notes |
|---|---|---|---|
| 1, 9, 17 | Login, admin, reset links | N/A | No accounts. |
| 2, 11 | Keys and secrets | OK | Key in `GM_setValue` storage; sent in an Authorization header, not the URL (`src/api.ts`). Not logged. |
| 3, 10 | Database, queries | N/A | No database. |
| 4 | HTTPS | OK | API calls to `https://api.torn.com` only. |
| 5 | Hash passwords | N/A | No passwords. |
| 6 | Validation | Not re-reviewed | API replies are used by `src/api.ts`; re-check parsing in a later pass. |
| 7 | XSS | Not re-reviewed | The UI is built in `src/ui.ts`; grep for `innerHTML` and review in the next pass. |
| 8 | Logging | Not re-reviewed | |
| 12 | Rate limits | OK | A rejected key is dropped and not sent again (`rejectedKeys` in `src/api.ts`); polls once a minute. |
| 13-16, 18, 19, 23 | Web server checks | N/A | No server. |
| 20 | Debug | Not re-reviewed | |
| 21 | Update dependencies | Partly | `npm audit --omit=dev`: 0. `npm audit` (all): 9 (3 moderate, 3 high, 3 critical) in build and test tools only; `npm audit fix` applied what is safe, the rest needs `--force` major upgrades of build tools. Open, planned upgrade. |
| 22 | Unused packages | Not run | `npx depcheck`. |
| 24, 25 | Git history, leaked keys | Not run | `gitleaks git` not run in this pass. The repo is public: run it before the next push. |
| 26, 27 | Review and report | Partly | This table plus 20 passing unit tests; no browser test. Items marked "Not re-reviewed" are open, not passed. |


## Framework alignment (ISO 27001 / SOC 2 / HIPAA), first pass 2026-12-29

Built to align with ISO 27001, SOC 2 and HIPAA controls. **Not certified or audited.** HIPAA does not apply: no health data. Policies: `docs/SECURITY_POLICIES.md`. Dated proof: `docs/evidence/`.

| # | Control | Status | Evidence / notes |
|---|---|---|---|
| 1 | Least privilege and roles | OK | Asks for the lowest Torn key access that works (Minimal or Limited); script runs only on the pages it matches. |
| 2 | Multi-factor authentication | Open: needs the user | Confirm MFA on GitHub, Greasy Fork and email accounts used to publish. |
| 3 | Session timeout | N/A | No sessions. |
| 4 | Access reviews | Open: needs the user | Who can publish the script. Next due 2027-06-29. |
| 5 | Unique IDs / traceability | N/A | Runs for one player locally. |
| 6 | Data classification | Done | Player's Torn key = secret (local only); game data = the player's own. |
| 7 | Encryption in transit / at rest | Partly | HTTPS to api.torn.com only. Key and cache sit in the userscript manager's storage, not encrypted by us; other scripts the player installs may be able to read torn.com page storage (see check notes above). |
| 8 | Minimum necessary | OK | Only the selections the feature needs; nothing sent to the author. |
| 9 | Retention and deletion | OK | Player-controlled delete/clear option. |
| 10 | Backups and restore tests | OK | Public GitHub repository holds the source; rebuilds with . | |
| 11 | Change control | Partly | Automated tests (20 (2 files)) run before release; no CI. |
| 12 | Audit logging | N/A | Runs on the player's device; no server events. |
| 13 | Monitoring and alerting | N/A | No service to monitor. |
| 14 | Vulnerability management | OK | `npm audit` clean for what ships; dev tooling noted in check 21. |
| 15 | Incident response plan | Done | `docs/SECURITY_POLICIES.md` section 6 (a leaked or rejected key: remove it, tell the player to revoke it in Torn). |
| 16 | Continuity / disaster recovery | OK | Rebuild from source. |
| 17 | Clean builds | OK | `package-lock.json`. |
| 18 | Risk register | Done | Below. |
| 19 | Vendor review | OK | Only Torn API; no PHI; Torn's API terms audited 2026-12-18. |
| 20 | Asset inventory | Done | Script source, build output, Greasy Fork or install page, GitHub repo (if any). |
| 21 | Written policies | Done | `docs/SECURITY_POLICIES.md`. |
| 22 | Device hygiene | Open: needs the user | Disk encryption and screen lock on the build PC. |
| 23 | Physical | N/A | No hardware. |

### Risk register (reviewed 2026-12-29, next review 2027-06-29)

| Risk | Likelihood | Impact | Control | Status |
|---|---|---|---|---|
| Player's Torn key exposed by another script | Low | Medium | Minimal key, stored in manager storage, delete option | OK |
| Breaking Torn's API or scripting rules | Low | High | Rules audit 2026-12-18; rate limits; stop on rejected key | OK |
| Publisher account taken over, malicious update | Low | High | MFA, unique password | Open: confirm MFA |
| Vulnerable dev tool on the build PC | Low | Low | Not shipped | OK |
