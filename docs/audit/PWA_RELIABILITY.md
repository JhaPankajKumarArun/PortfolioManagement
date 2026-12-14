# PWA and browser reliability

Baseline PortfolioManagement `59501adc6c5c12a439086ce3dbb821da3695d9a2` and MutualFundDataHub `4922ef65971fbcd8eab124b2e0e0be6a91a9c406`.

- **PM-013 (P1)** PWA version consistency during install and activation. Source accepts any successful nonopaque asset response for each shell URL. No mixed-release incident was observed.
- **PM-016 (P2)** CAS and real-device release verification. README.md:29–35 lists installed iPhone checks. Test coverage section reports execution and local WebKit dependency results.

- Public production returned HTTP 200 for the HTML, manifest and service worker and all three were byte-identical to baseline. The worker name is `my-portfolio-pwa-v399-peer-retry-tax-context`.
- `sw.js` stages mandatory shell assets in batches of four, retries failed fetches and rejects incomplete installs. `register-sw.js` detects waiting workers, requests activation explicitly, reloads the accepting tab and prompts other tabs on controller change. Recovery HTML is exempt from navigation caching.
- Public-market cache is separate from the shell. Policy is network-first with cache fallback and no general expiration cleanup in that worker. Data consumers apply their own freshness checks. Profile storage growth and check cache retention in a representative long-lived install.
- Independent production Chromium passed the four main tabs at a mobile viewport and reloaded offline with the synthetic ledger intact. Local Chromium exercised startup, responsive navigation, storage, offline reload and recovery fixtures. The pinned production CI run reports browser and offline checks in Chromium and WebKit. Physical iOS, safe-area viewport behavior after reopening from the home screen and eviction remain device checks.
- Keep update-in-place behavior. Verify cache cleanup, recovery route access and same-ledger persistence on an actual iPhone across two deploys before treating release lifecycle as fully verified.
