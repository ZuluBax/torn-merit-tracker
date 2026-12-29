# 2026-12-29: framework baseline (ISO 27001 / SOC 2 / HIPAA alignment)

Done by Claude Code for the owner. First pass; nothing was backdated.

## Checked
- `npm audit --omit=dev`: 0 vulnerabilities (nothing vulnerable ships in the script).
- `npm test`: 20 (2 files) passed.
- Read the existing security table and the Torn API-terms audit (`ClaudeShared/reference/torn-tools-api-terms-audit-2026-12-18.md`).

## Changed
- Added `docs/SECURITY_POLICIES.md` and the framework-alignment section in `docs/SECURITY.md`. No script code changed, nothing released.

## Not verified
- MFA on GitHub / Greasy Fork accounts, device encryption. In-browser behaviour was not re-tested today.
