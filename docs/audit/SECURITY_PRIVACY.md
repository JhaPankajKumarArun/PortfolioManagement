# Security, privacy and persistence

Baseline PortfolioManagement `59501adc6c5c12a439086ce3dbb821da3695d9a2` and MutualFundDataHub `4922ef65971fbcd8eab124b2e0e0be6a91a9c406`.

- **PM-010 (P0)** Holding removal can delete an unrelated asset. Handler predicate t.name!==cur removes both. js/engines/portfolio.mjs:45–48 already anticipates ambiguous names. No personal or production deletion was attempted.
- **PM-011 (P1)** Vendored PDF parser dependency. CVE-2024-4367 / GHSA-wgrm-67xf-hhpq lists <=4.1.392 and first patched 4.2.67. App passes isEvalSupported:false.
- **PM-012 (P2)** Browser security headers and inline execution policy. HTTP 200 production response, no Content-Security-Policy. Several templates use innerHTML and encode strings with esc. No confirmed untrusted execution from this review.

- CAS reader, local ledger, saved goals, redaction and backup generation are in-browser. The reviewed import path reads a local file and passes bytes/password to a same-origin vendored worker. No upload, analytics script or document exfiltration was established. No personal data was used for this audit.
- Scheme-specific public-data requests disclose codes to the addressed market provider. They do not, in the inspected paths, send PAN, folio, CAS bytes or position values. The request origin and scheme code can still reveal interest in a fund. Keep credentials omitted and minimize requests. PM-014 addresses unnecessary catalog traffic.
- DOM review traced identifiers and fund names through escaping helpers and some template insertion points. This was a defensive review. No exploit, hostile document payload or assertion of complete injection resistance. See the [PDF.js advisory](https://github.com/advisories/GHSA-wgrm-67xf-hhpq).
- `storage.mjs` checks object shape, validates corporate actions and tax data, and checkpoints earlier portfolio snapshots. `integrity.mjs` and import flows guard ledger-level input. IndexedDB mirrors snapshots and caches public data; the primary portfolio is localStorage and backups are user-controlled. These are local persistence mechanisms, not encryption or an eviction guarantee.
- Concurrent-tab conflict detection compares a baseline before writing. The sequence is not a cross-tab transaction. Both storage quota failures and concurrent destructive operations deserve browser fixtures. No race-induced data loss was reproduced.
- No secrets or personal information were included in fixtures, logs or committed reports. Dependency inventory is source-based because the browser app has no package lock for its vendored assets. This is not a comprehensive package advisory scan.
