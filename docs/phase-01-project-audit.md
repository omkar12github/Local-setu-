# Phase 01 — LocalSetu project audit

27 December 2026 · Baseline `80061987ae6c54b8a37d0949a8249c947dd11fb7`

The Windows checkout was clean before and after backup. Its main branch matched GitHub. This phase changes documentation only.

## Local checks

| Check | Observed result |
| --- | --- |
| Django 5.2.20 on Python 3.13.5 | System check passed |
| PostgreSQL 18.3 | Connected, 35 tables visible |
| Migration state | Core 0001 through 0008 applied, no planned operations or model drift detected |
| React 19.3.1, React Router 7.18.7, Vite 8.4.1 | Production build passed on Node 22.16.0 and npm 10.9.2 |
| Git exclusions | Checked environment files, private business images, resumes, SQLite file and dependency folders were ignored |

The build warned about a 656.80 kB JavaScript chunk and React Router module directives. Review route splitting during performance work. The local build and system checks do not establish full test coverage.

## Recovery checkpoint

The operator created a source ZIP, a complete Git bundle, a PostgreSQL custom dump, private media and environment copies, a baseline commit record and a SHA-256 manifest outside the checkout. Git verified the bundle. PostgreSQL listed the dump contents successfully. The manifest was generated, but no independent checksum comparison or full restore was reported.

Keep the backup private. For recovery testing, verify the manifest locally, clone the bundle into a fresh directory, confirm the baseline, and restore the dump into an isolated empty database. Check migrations, representative records and private media before relying on a restore. Never commit backup data or credentials.

## Next phase

Extend district support beyond Palamu and Garhwa across business, account, shopping and job flows. Preserve existing records and validate changes against a development database. The reviewed CI workflow runs on main pushes and pull requests targeting main.
