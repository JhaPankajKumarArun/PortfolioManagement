# Production validation

Production was checked after remediation and still serves the authorized main PWA v399. DataHub main remains `4922ef65971fbcd8eab124b2e0e0be6a91a9c406`; the public holdings endpoint still reports zero authorized codes. Baseline audit verified the live v399 app through startup, navigation, an activated worker, offline reload and persistence using isolated fixture data. Remediation branch v400 has not been merged or deployed. Branch tests do not count as production validation.

After a reviewed merge and successful checks, verify the installed v399 to v400 upgrade on the public URL with a synthetic ledger. Exercise navigation, NAV refresh, a password-protected synthetic import, an unavailable DataHub disclosure, filters, retention of local storage and offline reload. Validate iPhone standalone separately.

Rollback is a reviewed revert of the offending application commits with a new worker cache name and regenerated asset digests. Do not overwrite portfolio storage or ask users to reinstall. If a worker cannot update, use the existing recovery page to reset only its registration.
