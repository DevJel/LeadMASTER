# LeadMASTER — Engineering and Agent Handover

**Repository:** `DevJel/LeadMASTER`  
**Production release branch:** `main`  
**Product:** LeadMASTER  
**Production URL:** https://leadmaster.jelvan.pro  
**Public documentation:** https://leadmaster.jelvan.pro/#documentation  
**Agent guide:** https://leadmaster.jelvan.pro/llms.txt

> This document is the maintainer handover. Follow it before making changes. It is not permission to use operator credentials, internal provider consoles or another user's account.

> **Draft API branch:** Migration 0015 and an account-scoped draft module exist in the feature branch, but the Worker has no route to it; it is not deployed or wired to the dashboard. Apply migrations only through an approved, verified release plan; test concurrency, account isolation and UI behavior before enabling. The current Worker contains an undefined `connect` argument in developer email dispatch: an isolated local test observed a 503 on an unauthenticated request instead of 401. A local fix was tested but not committed or deployed; verify and correct it through the normal reviewed change process.

## Staged mail detail safety changes (not deployed)

Sent HTML preview is sandboxed and blocks active/remote content. The incoming original remains downloadable; individual attachments and incoming HTML are not extracted. Unsafe outbox retry controls were removed pending a complete immutable-message and idempotency design. Threading, attachment transport and standards-compliant replies are not implemented; see `docs/MAIL_THREADS_DESIGN.md`. Validate Android WebView downloads and authenticated account behavior separately.

## Premium inbox and navigation refinement (staged; not deployed)

The current UI change is being implemented in `required-componets-design/App.tsx`. It removes inbox category tabs and category filtering, replaces the favicon-only header mark with the transparent full LeadMASTER logo, centers the search field, right-aligns Help/Refresh/Apps, moves Profile & Settings to the sidebar footer, removes Settings from primary navigation, and adds desktop sidebar collapse/expand plus a mobile bottom-edge drawer opener. The Android companion shares this React surface through its authenticated WebView; no native Android change is required. The screenshot automation and UI regression tests are updated with the new navigation. Do not call this deployed until CI generates `public/dashboard-app.js`, `public/dashboard-app.css` and `src/static-assets.mjs`, the authenticated browser smoke check passes, and the production Worker is actually updated.

## Smart recipient validation (staged; not deployed)

The recipient validation change is isolated in `feature/smart-recipient-validation-20261207` and reviewed in the associated pull request. It shares `src/recipient-import.mjs` between the composer and authenticated send route, preserves malformed/original paste for review, requires explicit typo-suggestion confirmation, and validates To/Cc/Bcc/Reply-To before queue submission. Automated CI and generated bundles must pass before merge. Actual desktop and Android clipboard acceptance, authenticated production UI verification and controlled live delivery are separate release gates; do not claim those from unit tests or APK compilation alone.

## Documentation screenshot atlas

`assets/screenshots/` holds watermarked desktop/mobile UI captures produced by `scripts/capture-screenshots.mjs`; [docs/screenshots/README.md](docs/screenshots/README.md) records the viewport, fixture and gallery. The code-entry screenshot renders existing markup without running login or verification, and none of these images prove live deployment or device acceptance. Stack icon sources and license are in `assets/stack-icons/README.md`. The `required-action/project/` and `required-action/ANDROID APK/` README files are historical snapshot copies, not maintained current documentation.

## 1. Product purpose and truthful status

LeadMASTER is an email workspace and developer integration service. The landing page and integrated documentation are the public product entry point. Human sign-in, API-key management, account-scoped REST routes and webhook code exist. The dashboard displays the authenticated account identity and API base URL, and links to the developer console; campaigns, audiences, persistent templates, domain management and analytics are not complete modules. The email API and webhook paths require controlled authenticated end-to-end acceptance testing before delivery guarantees can be claimed.

The current authentication rollout supports one configured administrator identity. Account-scoped data ownership is implemented in the account-isolation branch, but self-service registration, multiple independent users, team invitations, organization switching and delegated membership management are not implemented. Never describe those capabilities as live.

MCP is an experimental read-only prototype and is not mounted in production. No public MCP endpoint or production send tool exists.

## 1A. Feature architecture and implementation maps

Use [`docs/FEATURES.md`](docs/FEATURES.md) as the canonical index for feature behavior and Mermaid diagrams. It links to the 14 feature guides under `docs/features/`. Each guide records the currently implemented path, API/data connections, authorization boundary, error behavior, tests and limitations. The older documents below remain detailed references for their specialist workflows; update both the specialist guide and feature index when behavior changes.

Canonical page URLs use extensionless browser paths: `/`, `/login`, `/dashboard`, `/help-center`, `/docs`, `/privacy`, `/terms`, `/developer-api-keys` and `/mcp-info`. The Worker resolves them to existing page assets internally. Legacy `.html` bookmarks redirect to the canonical path with query strings preserved.

## 2. Non-negotiable product identity and confidentiality

- All user-facing product UI, landing copy, dashboard text, status messages, API docs, agent responses and examples must refer to the service as **LeadMASTER**.
- Do not disclose internal hosting, database, deployment, email transport, SMTP, provider, account, worker, secret-store, infrastructure or operator details in the UI or customer-facing responses.
- Do not disclose internal provider status as if it were LeadMASTER product status. Report only observable LeadMASTER capability and request outcomes.
- Do not expose internal binding names, account IDs from other users, database identifiers, secret names, deployment IDs, operator account names, infrastructure diagrams or internal credentials in public UI.
- Internal engineering configuration may retain the details required to operate the application. Keep those details out of product UI and public machine-readable documentation.
- Legal privacy disclosures are an exception where applicable law requires naming a processor or data recipient. Never conceal legally required privacy information; obtain privacy review before changing such disclosures.
- If asked about an underlying platform, explain that LeadMASTER is the product interface and provide only approved product-level information.

## 2A. Public page URLs

Browser-facing HTML pages use extensionless canonical paths. The Worker resolves each clean path to the existing static HTML asset internally, so the UI, session model, API endpoints and backend behavior remain unchanged.

| Canonical browser URL | Internal page asset | Access |
|---|---|---|
| `/` | `/index.html` | Public |
| `/login` | `/login.html` | Public |
| `/dashboard` | `/dashboard.html` | Authenticated session required |
| `/help-center` | `/help-center.html` | Public |
| `/docs` | `/docs.html` | Public |
| `/privacy` | `/privacy.html` | Public |
| `/terms` | `/terms.html` | Public |
| `/developer-api-keys` | `/developer-api-keys.html` | Authenticated session required |
| `/mcp-info` | `/mcp.html` | Public informational page |

Legacy `.html` page URLs permanently redirect to their canonical extensionless path and retain query parameters. Dashboard bundles and preview assets remain session-protected. Do not rewrite API paths or asset filenames as part of this page-URL convention. When adding a new public page, add its canonical/legacy mapping in `src/page-routes.mjs`, add the page to the static asset allowlist, update navigation links, and add route regression tests.

## 3. User/account context — highest priority

Every user-facing operation must be grounded in the current user's own LeadMASTER account context.

1. Confirm which LeadMASTER account the user selected or authenticated.
2. Read current account information from that account's authenticated workspace, saved account context or account-specific API response.
3. Use only that account's current account ID, API endpoint, API keys, webhook endpoints, signing secrets, integration configuration and saved information.
4. Never use internal operator access, shared platform credentials, developer test credentials, another user's account, or a guessed account ID.
5. Never enumerate account IDs or query another account to "discover" a user's data.
6. An account ID is a locator, not proof of authorization. The server must validate the Bearer key, scope, account match and resource ownership for every protected request.
7. If the user's account context is missing or ambiguous, stop and ask the user to select or connect the correct LeadMASTER account. Do not fall back to internal credentials.
8. All created resources must store explicit ownership: account ID plus creating API key or member identity. This applies to email requests, webhooks, webhook secrets, delivery records, API keys and any future MCP resource.
9. A resource lookup must include the account owner in its database predicate. Never fetch globally and filter in the browser.
10. Cross-account requests should return a non-disclosing not-found or unauthorized response; do not reveal whether another account's resource exists.

### Current rollout boundary

The account migration creates an opaque account ID for the authenticated identity and backfills existing developer resources using their recorded key owner. The current login system still accepts one configured administrator identity. Do not imply that every public visitor can create a separate account until registration and account lifecycle are implemented.

## 4. Account-specific API contract

The account root is:

`/api/v1/accounts/{account_id}`

The exact account ID is returned by the signed-in account console and API-key creation response. The account metadata route requires a key from the same account:

- `GET /api/v1/accounts/{account_id}`

Email:
- `POST /api/v1/accounts/{account_id}/emails` — `email:send`
- `GET /api/v1/accounts/{account_id}/emails/{request_id}` — `email:read`

Webhooks:
- `POST /api/v1/accounts/{account_id}/webhooks` — `webhook:manage`
- `GET /api/v1/accounts/{account_id}/webhooks` — `webhook:manage`
- `DELETE /api/v1/accounts/{account_id}/webhooks/{webhook_id}` — `webhook:manage`
- `GET /api/v1/accounts/{account_id}/webhooks/{webhook_id}/deliveries` — `webhook:manage`

Legacy unscoped `/api/v1/emails` and `/api/v1/webhooks` routes must fail closed. Do not silently route them to a shared account.

### API key rules

- API keys are random, hashed at rest and displayed once.
- Every key has one account owner and a minimum set of scopes.
- Create separate keys per integration and environment.
- List and revoke keys only inside the current authenticated account.
- Key creation response must include that account's `account_id`, `api_base_url`, `email_endpoint` and `webhook_endpoint`.
- Never expose a key in browser bundles, public docs, logs, chat or source control.
- A valid key from account A must not access account B, even if the caller supplies account B's URL.

### Email request ownership

Every email request must store `account_id` and `api_key_id`. Idempotency is unique per API key. Status lookup must require both account and creating key. The send operation must never use a caller-supplied sender identity or hidden platform-wide account context.

### Webhook ownership

Every webhook stores `account_id` and `api_key_id`. Delivery dispatch must filter by both. Delivery history must join through an owned webhook and enforce the same account and key. Webhook signing secrets are one-time reveal; protect them server-side. Never dispatch one account's event to another account's callback.

## 5. Human login vs AI agent access

Human administrator login uses password, human security verification and email OTP. The single configured primary administrator is exempt from IP/email request throttles; Turnstile, password verification, OTP expiry, single-use and the five-incorrect-attempt cap remain enforced. It is not an agent integration.

AI agents:
- Must not open, automate, scrape, solve, bypass or replay the human security challenge.
- Must not request a user's password, OTP, browser cookie, challenge token or site key.
- Must not access login configuration endpoints to obtain security challenge details.
- Must use a server-side account-bound LeadMASTER API key with least-privilege scopes.
- Must not treat a browser session as an agent credential.

There is no agent bypass or challenge-free route for human login. The REST API is the supported server-to-server integration.

## 6. MCP policy

Current status: not mounted in production; no public endpoint; prototype is read-only and cannot send email.

Before MCP can be released:
- Each MCP client must authenticate a specific LeadMASTER account.
- Account context must be derived from the authenticated principal, never trusted from caller-supplied arguments.
- Each tool must enforce account membership, resource ownership and per-account scopes on the server.
- MCP must call the same account-scoped service functions as REST; no direct database, provider or operator access.
- Use per-account credentials, revocation, rate limits, audit events and abuse controls.
- Do not reuse human session cookies or API keys as an MCP protocol token without a separately reviewed credential exchange.
- Prevent cross-account enumeration, IDOR, prompt injection, tool-argument account substitution and data exfiltration.
- Add negative tests for account A attempting to read, mutate, revoke or receive events belonging to account B.
- Only then publish an MCP URL and update the landing page, README, API docs and `llms.txt`.

Until then, keep `/mcp` unavailable and direct integrations to the account-scoped REST API.

## 7. Architecture and data flow

### Human and account flow

```mermaid
flowchart TD
  U[User] --> UI[LeadMASTER login]
  UI --> V[Password + human verification]
  V --> OTP[Email one-time code]
  OTP --> S[Secure session]
  S --> AC[Resolve account from authenticated identity]
  AC --> M[Account membership and role]
  M --> W[Account workspace]
  W --> K[Account-owned API keys]
```

### Account-scoped email and webhook flow

```mermaid
sequenceDiagram
  participant User
  participant Console as LeadMASTER Console
  participant Agent as User's Agent/Server
  participant API as LeadMASTER API
  participant DB as Account Data
  participant Mail as Email Service
  participant Hook as User Callback
  User->>Console: Generate scoped API key
  Console-->>User: Key once + account ID + endpoint URLs
  User->>Agent: Configure account ID and key securely
  Agent->>API: Account-specific email POST
  API->>API: Authenticate key and validate account path
  API->>API: Check scope, rate and idempotency
  API->>DB: Insert account-owned email request
  API->>Mail: Submit message
  Mail-->>API: Acceptance/failure/uncertain result
  API->>DB: Update request and status
  API->>DB: Select webhook by same account + key
  API->>Hook: Signed event callback
  API-->>Agent: Account-scoped request ID and status
```

### Isolation boundary

```mermaid
flowchart LR
  subgraph AccountA[Account A]
    KeyA[Key A] --> EmailA[Email records A]
    KeyA --> WebhookA[Webhooks A]
    WebhookA --> LogsA[Delivery logs A]
  end
  subgraph AccountB[Account B]
    KeyB[Key B] --> EmailB[Email records B]
    KeyB --> WebhookB[Webhooks B]
    WebhookB --> LogsB[Delivery logs B]
  end
  KeyA -. deny .-> EmailB
  KeyA -. deny .-> WebhookB
  KeyB -. deny .-> EmailA
  KeyB -. deny .-> WebhookA
```

## 8. Change protocol — update every affected layer

For every code change, review and update all affected layers in the same branch:

| Layer | Required work |
|---|---|
| UI | Landing, login, dashboard, API key console, responsive states, accessibility and account context |
| API | Routes, methods, schemas, account IDs, scopes, idempotency, errors and rate limits |
| Backend | Service logic, D1 predicates, migrations, secret boundaries, webhook dispatch and recovery |
| Security | Authentication, authorization, account isolation, IDOR, prompt injection and log redaction |
| Tests | Unit, integration, negative, regression and cross-account tests |
| Public docs | Landing Documentation tab, route examples, feature status, agent guide and crawler rules |
| Technical docs | `docs/API.md`, `docs/MCP.md`, auth/queue/security references |
| README | Capability matrix, repository map, setup, flow and Mermaid diagrams |
| Agent handover | This file: architecture, account rules, risks, release checks and exact deployment status |
| Change log | `CHANGELOG.md`: date, changes, tests and deployment status |
| Assets | Rebuild `src/static-assets.mjs` from canonical `public/` files |

If a layer is unaffected, write down why. Never leave generated assets stale after changing a public file.

## 9. Engineering best practices

- Keep handlers small and separate route parsing, authentication, authorization, business logic and persistence.
- Use parameterized SQL only.
- Include `account_id` in every query predicate for tenant-owned resources.
- Never rely on opaque IDs alone for authorization.
- Validate content type, body size, schema, enum values, URL schemes and rate limits server-side.
- Use secure random tokens; hash API keys; encrypt webhook secrets; reveal secrets once.
- Use constant-time signature comparisons and verify webhooks against the exact raw request body.
- Treat all user-provided email content and callback URLs as untrusted input.
- Block callback SSRF; DNS rebinding and private-address resolution require explicit defenses before declaring URL validation complete.
- Use idempotency for side effects and document uncertain outcomes.
- Keep internal details and secrets out of errors, logs, public docs and UI.
- Keep product language vendor-neutral and refer to LeadMASTER.
- Preserve existing production behavior until migrations and compatibility tests pass.
- Do not enable experimental features by changing flags alone; complete threat modeling, authorization, tests and rollback first.

## 10. Repository map

- `worker.js` — route handling, authentication and account resolution.
- `src/developer-api.mjs` — account-bound API keys, email submission, status and account metadata.
- `src/developer-webhooks.mjs` — account-owned webhook lifecycle and dispatch.
- `src/turnstile.mjs` — human login security verification only.
- `public/index.html` — canonical landing page and integrated docs.
- `public/login.html` — human login UI.
- `public/dashboard.html` — authenticated dashboard shell.
- `public/developer-api-keys.html` — account developer console.
- `public/llms.txt` and root `llms.txt` — machine-readable agent rules.
- `public/robots.txt` — crawler preferences; not access control.
- `migrations/` — ordered schema migrations.
- `test/` — automated tests.
- `docs/API.md` and `docs/MCP.md` — detailed integration contracts.
- `README.md` — project and developer handover summary.
- `AGENTS.md` — mandatory instructions for AI agents.

## 11. Release gates

Before deployment:
1. Verify migration order and run migration against a staging database first.
2. Confirm all existing API keys and webhook records are backfilled to the correct owner account.
3. Confirm no records remain with null account ownership; quarantine or reject any orphan.
4. Test account A and account B keys against each other's account routes; all cross-account attempts must fail.
5. Test key revocation, insufficient scopes, malformed account IDs, missing account IDs and legacy unscoped paths.
6. Verify email idempotency and status lookups are key- and account-scoped.
7. Verify webhook create/list/revoke/delivery history and dispatch are account-scoped.
8. Verify webhook HMAC, timestamp, raw-body and duplicate-event handling.
9. Rebuild static assets.
10. Run the complete test suite and check the generated dashboard bundle.
11. Deploy and smoke-test public pages, account API, security boundaries and MCP 404 behavior.
12. Perform controlled authenticated email and webhook callback acceptance tests.
13. Capture genuine landing, login, authenticated dashboard and dashboard-tab screenshots. Do not fabricate them or claim a protected view was captured without an authorized session.
14. Update README, this handover, `llms.txt`, landing docs and changelog with exact deployed state.

## 12. Screenshot evidence

The maintained [screenshot atlas](docs/screenshots/README.md) indexes the watermarked desktop/mobile captures in `assets/screenshots/`, their viewport and fixture setup, reproduction commands, and limitations. CI also retains separately generated synthetic message-safety test captures in its artifact. These are local previews, not production or Android-device evidence. Do not automate the human login challenge or use real credentials or account data. Owner-captured authenticated evidence, if needed, must use an authorized test account and redact identifying or secret information.

## 13. Current branch and deployment state

The account-scoped route implementation is on `main`. The production account migration is now applied and tracked in `d1_migrations`; the active production Worker contains the matching account-specific routes. Do not describe the product as self-service multi-user: the current human login still accepts one configured administrator identity. Live authenticated account-isolation checks, SES inbox acceptance, webhook callback receipt and real browser login remain separate release-verification tasks.
Tests and source inspection do not prove live Turnstile, OTP receipt, browser login, SES inbox delivery, webhook callback receipt or quota behavior.

## 10. Production release checklist
1. Confirm repository `DevJel/LeadMASTER`, branch `main`, Cloudflare account and Worker.
2. Inspect `wrangler.jsonc`, bindings, Secrets Store references and D1 migrations.
3. Update canonical `public/` files.
4. Run `npm ci --ignore-scripts`, then `npm run build:assets`; inspect asset paths/MIME types.
5. Run `npm test` and `npm run check:dashboard`.
6. Review complete diff and `git diff --check`.
7. Deploy with `npx wrangler deploy` from the verified repository/account.
8. Verify `/`, `/index.html`, `/#documentation`, legacy redirects, `/api/auth/config`, unauthenticated protection, API method/auth behavior and active Worker version.
9. Record exact deployment/version, checks and blockers in this file and `CHANGELOG.md`.

### Controlled acceptance tests still required
- Browser Turnstile + password + OTP + dashboard + logout.
- OTP delivery to the authorized mailbox.
- API key create/revoke and scope enforcement.
- Controlled SES API send to an approved mailbox; distinguish SMTP acceptance from inbox receipt.
- Webhook registration, callback HMAC validation, delivery history and negative/replay tests.

### Rollback
Use Cloudflare Worker versions/deployments to route traffic to the last known-good version. Verify the selected version and traffic percentage, then repeat route and landing smoke checks. Do not delete D1, rotate secrets or revert schema migrations as a first-line rollback.

## 11. Latest deployment record — 2026-11-09
- Cloudflare Worker version: **113**.
- Version ID: `74522785-4f5f-43be-bd53-c70c4d8092bf`.
- Deployment ID: `8a552314-390a-42e2-b5be-89105ef86c69`.
- Traffic assignment reported by Cloudflare: **100%** to version 113.
- Cloudflare bundle inspection confirmed the root-to-`/index.html` mapping, integrated documentation markup, production status copy, documentation search logic, and compatibility redirect assets are present in the uploaded Worker bundle.
- Automated `npm test` was **not run** in this execution environment. No real browser sign-in, SES inbox delivery or webhook callback acceptance test was performed.

## 12. Handover status
Authentication, API-key, email and webhook route implementations are deployed. Landing-page documentation is the canonical public destination. Queue and MCP remain experimental/not deployed. Dashboard remains a shell. Real authenticated browser, SES inbox and webhook callback acceptance tests remain outstanding.


## 12. AI-agent and public-documentation handover
- Public machine-readable guide: `/llms.txt`; crawler policy: `/robots.txt`. Both are served from the same production asset bundle as the landing page.
- The landing page Documentation tab links to the AI-agent guide and contains copy-ready REST API instructions. Agent docs must never expose the human sign-in challenge, challenge tokens, public site key or internal provider details.
- Agent authentication is a server-to-server LeadMASTER API key with the minimum required scope. Do not automate human administrator login or request an OTP/challenge from the user.
- MCP is not deployed. `/mcp` returns an explicit 404 with guidance to use the REST API. Do not publish a production MCP URL until a complete authorization, transport, tool, rate-limit, monitoring and end-to-end security release is completed.
- Public product surfaces must say LeadMASTER and describe product capabilities only. Keep infrastructure/vendor details in internal engineering documents and private configuration; do not expose internal worker names, database bindings, account IDs or provider status in the app UI.
- Legal privacy notices may need to identify processors depending on applicable law and actual data flows. Do not conceal a legally required processor disclosure; obtain privacy/legal review before publishing changes.
- Every feature or route change must update `llms.txt`, `robots.txt` where relevant, the landing-page documentation, API reference, README, this handover and the changelog.


## 13. Latest deployment record
- Active Worker version: `050eacd1-e8e6-4f4b-935e-b202390dcf2c` (version 137).
- Deployment: `a6fa638f-4704-45c4-9bc5-57dd1ba3128a`, 100% traffic.
- Uploaded module validation: successful; seven Worker modules included.
- Static bundle: 25 assets, including `/index.html`, `/llms.txt` and `/robots.txt`.
- Source-level checks: public landing page contains the agent integration section; the public UI no longer names underlying infrastructure vendors; `/mcp` returns an explicit unavailable response in source.
- External HTTP checks: blocked by the connected tool's outbound-domain policy (403 generated by the tool environment, not a LeadMASTER response). Do not report public HTTP smoke tests as passed until tested from a normal browser or external client.
- Unit test suite was not run in this tool session. Run `npm ci --ignore-scripts`, `npm run build:assets`, `npm test` from the repository before the next release.


## Production schema release — 2026-11-09
- Applied the exact account ownership schema from `migrations/0004_account_scoped_integrations.sql` to the production database in 14 sequential statements.
- Created Wrangler's `d1_migrations` tracking table and recorded `0002_developer_email_api.sql`, `0003_developer_webhooks.sql` and `0004_account_scoped_integrations.sql` as applied. The production database did not previously have a migration ledger; the earlier schema was already present, so the two earlier migration names were recorded only after verifying their tables and columns existed.
- Verified `accounts`, `account_members`, `developer_api_keys`, `developer_email_requests`, `developer_webhooks` and `developer_webhook_deliveries` exist. API-key, email-request and webhook row counts were all zero before migration; no records were discarded or reassigned.
- Active production Worker version: **144**, version ID `7389cdba-7994-49f9-a8a6-dd060d1dc957`; deployment ID `65119b3e-77c9-4cda-9232-ee79573f82ec`; Cloudflare reports **100% traffic** on that version.
- Verified configured D1 and Secrets Store bindings against the production Worker settings. Existing secrets were not read, exposed, rotated or replaced.
- The configured sender `hello@work.jelvan.pro` is verified and sending-enabled in SES Sydney. It remains configured; no sender identity change was made.
- Not yet verified end-to-end: browser login, live Turnstile, OTP mailbox receipt, email inbox delivery, webhook callback receipt, authenticated cross-account negative tests, and public HTTP route checks. Webhook URL validation still needs stronger DNS/private-address/redirect protections before claiming full SSRF resistance.
- No new Worker version was uploaded for this schema-only release because version 144 already contained the matching account-scoped route code and production bindings. Rollback of the schema is not recommended; use Worker-version rollback only for a code regression.


## Mandatory dashboard production integration — 2026-11-09

- The canonical React dashboard is `src/Mandatory LeadMASTER Dashboard.html`; the public mirror is `public/dashboard.html` and must be byte-for-byte identical. The static bundle is generated by `npm run build:assets`.
- Connected authenticated account/profile, mail counts, activity, inbox and sending queue, suppression management, API-key scopes, and account-scoped webhook management with one-time signing-secret reveal.
- The UI uses honest unavailable states for saved templates, contacts/segments, multiple inboxes, scheduled campaigns, automation workflows, open/click analytics and DNS verification; these have no production backend contract yet.
- Android native bottom navigation now follows mandatory mobile dashboard section IDs: `home`, `emails`, `audience`, `metrics`, `profile`. Other sections remain available through the dashboard drawer.
- Do not claim production visual or end-to-end verification until the CI test, screenshot, Android build (if relevant) and authenticated browser smoke tests complete successfully.


## Mandatory dashboard integration — 2026-11-09

- Canonical UI: `src/Mandatory LeadMASTER Dashboard.html`; production mirror: `public/dashboard.html`; build via `npm run build:assets`.
- Live integrations: account/profile, mailbox counts/activity, sending queue, suppression list, account API keys and webhooks. Webhook creation requires `webhook:manage` and reveals its signing secret once.
- Preserved isolated HTML preview for Emails and Templates using DOMPurify, sandboxed iframe and restrictive CSP.
- Honest unavailable states remain for template CRUD, contact lists, multiple inboxes, drafts/scheduling, automation, open/click analytics and DNS verification.
- Android native navigation mirrors `home`, `emails`, `audience`, `metrics`, `profile`.
- Do not claim production visual or end-to-end verification until CI, screenshots, Android build (if relevant) and authenticated smoke tests pass.


## Release verification update — 2026-11-09

- LeadMASTER CI run `42597803329`: tests and screenshots succeeded.
- Android APK run `42596263455`: build succeeded; debug APK artifact is available in the run.
- Canonical dashboard and public mirror are byte-for-byte identical; generated static bundle contains the dashboard, isolated preview JS/CSS and DOMPurify.
- Cloudflare Worker `leadmaster` deployment `71150f57-564d-48e2-ab24-6fd46b1a4130` is serving 100% traffic.
- Still outstanding: authenticated production UI click-through and real recipient mail-delivery smoke test. Queue acceptance must not be represented as confirmed delivery.


## Dashboard access-control fix — 2026-11-09

- Route checks normalize decoded URL paths and enforce `sessionFor()` before API routing, static asset lookup or preview-upstream proxying.
- Unauthenticated dashboard and asset requests redirect to `/login.html`.
- Case variants, percent-encoded paths, trailing slashes and unknown dashboard subpaths no longer bypass the gate or fall through to the preview upstream.
- Added a regression test asserting the gate runs before static and proxy routing.
- Production deployment and unauthenticated HTTP behavior must be verified after deployment completes.


## Inbound deletion safety

The merged change introduces `migrations/0008_inbound_deletion_claim.sql` and a persistent deletion claim. Only already-soft-deleted inbound messages can be claimed; restoration is blocked while pending, and retries repeat idempotent object cleanup before deleting the row. A 503 means the operation requires retry/reconciliation, not that the object is intact. Check and monitor pending records after rollout. The code was observed in the live Worker before migration 0008 was applied on 2026-11-09; the migration is now recorded in D1. Live delete/restore behavior has not been tested. Migration is additive; rolling back the Worker must not revive a pending row whose object may have been deleted. A staging rehearsal and a rollback strategy that accounts for pending claims remain release gates for subsequent changes.

This branch has not been deployed and did not change the UI, Android source or public API contract. The shared Android WebView must be checked for delete/restore behavior. Queue partial failure and the other finalization work remain outstanding.


## Pending suppression validation and dashboard audit

A feature branch fixes over-escaped server-side suppression email validation and introduces regression tests. `docs/DASHBOARD_CONTROL_AUDIT.md` records the initial control inventory and known gaps. No UI or schema change; validate the shared Android workflow when deployed. This branch is not deployed.


## Production schema and isolated staging release — 2026-11-10

- A separate D1 database `leadmaster-staging-release-20261110` was created in APAC. Production rows were not copied. The earlier `leadmaster-staging-synthetic-20261109` database contained pre-existing records and was preserved unchanged.
- Staging has separate main, queue-consumer and failed-consumer Workers; separate send and failed queues; and a separate inbound-mail R2 bucket. Staging secrets are synthetic. Its SMTP host is deliberately invalid, preventing real outbound mail.
- The four pending schema migrations (0009–0012) were rehearsed and verified in staging, then applied sequentially to production D1 `leadmaster-auth`. Its migration ledger is now continuous through `0012_mail_batch_progress_index.sql`.
- Production send and failed queues both had zero backlog before migration. Existing sent outcomes (six accepted, three failed) were not replayed.
- The queue-consumer configuration now binds the existing shared `SESSION_SECRET` Secrets Store entry. A production failed-message consumer config is also included. The existing SMTP host, username, password and sender are not rotated.
- A pre-migration D1 Time Travel bookmark was recorded and a D1 export reached `complete`; the export response did not provide a downloadable backup artifact, and a restore rehearsal is not claimed. D1 restore does not restore R2 objects.
- The full deployment and verification record is in [docs/PRODUCTION_RELEASE_2026-11-10.md](docs/PRODUCTION_RELEASE_2026-11-10.md).
- Remaining acceptance work: real browser login/Turnstile/OTP, unauthenticated dashboard-route test, actual queue failure and reconciliation tests, approved SES delivery to a test mailbox, global account-wide sender-rate coordination, mobile/Android and accessibility verification, and D1/R2 restore rehearsal. LeadMASTER must not yet be described as fully production-ready.

## Recipient-level queue correction — branch only, not deployed

The candidate consumer handles bulk To recipients separately with durable per-row claims and SES correlation tags, suppresses and reports each row independently, and rejects CC/BCC on new multi-To requests. For legacy queued batches, copies go only with the first original To recipient. Existing legacy batch claims are fenced from replay; claimed failures remain uncertain. The failed-queue handler distinguishes unclaimed pending rows from potentially sent claimed rows. The shared coordinator enforces a conservative recipient-based maximum of 10/s for its own paths, not other SES clients.

No provider configuration, account records, live queue, credentials, migrations, or production deployment were changed by this branch. This does not establish why a given accepted message was not delivered. Rollout requires quiescing old consumers, reconciling legacy/unknown batches, staging failure/restart tests, SNS event configuration checks and an explicitly approved test mailbox. Android uses the shared web implementation; source is unchanged and device acceptance is outstanding.

## Dashboard foreground loading verification — branch only

Foreground workspace loading and retry must reflect real snapshot results, never a fabricated empty state or success. `scripts/test-dashboard-load-states.mjs` exercises synthetic local loading, failure, retry and refresh; it does not validate authenticated production or Android device behavior. Follow the release checklist before deployment.

## Developer terminal-event correction — branch only

The mail queue consumer now attempts `email.failed` and `email.unknown` callbacks as well as `email.accepted` after committing the corresponding developer request state. Suppression at dispatch is a failed outcome. The callback remains best-effort and does not trigger a resend; a crash or callback failure can lose the event. Pre-queue failures may not produce callbacks. Synthetic tests cover the terminal states, redelivery, transaction failure, HMAC signing and account/key isolation.

This does not resolve webhook DNS rebinding/private-address egress, durable webhook retries, producer outbox/reconciliation, or the unfinished mail-threading and attachment work. Before release, test the actual queue consumer and callbacks in isolated staging, verify the deployed consumer version and its bindings, and follow the existing quiesce/reconciliation procedure. No live message or production deployment was performed for this change.

## Daily report validation correction — branch only

Corrected the coordinator-compatible report sender name and stable UUID message identifier without changing the existing report job ID. Fixed a health-check pattern that rejected valid sender addresses by validating with the mail transport's own checks. Added a reporter-to-coordinator-to-simulated-transport test; it does not establish live delivery. GitHub API rate limiting and missing optional account-audit access require separately provisioned least-privilege configuration. Never print credentials or reset unknown report outcomes. No production deployment, credential change or live report retry was performed.

## Sign-in verification resilience — branch change

Verification and existing-session access no longer require unrelated outbound-mail, password or security-check bindings; authentication storage, identity and OTP-key checks remain required where needed. This fixes one reproducible configuration-dependent 503, but does not establish the cause of any particular live failure. A synthetic Worker test now follows the generated code through the real coordinator validation to verification and session use, checks both message formats, expiry, leading zeroes and single use. A failed fallback session write with an uncertain outcome leaves the OTP claimed, requiring a fresh code rather than risking replay. No production credentials, login challenge, database or deployment were accessed or changed by this branch; a human must verify live sign-in after an authorized release.

## Foreground mail sounds — branch change

The shared dashboard now uses opt-in foreground sounds for new mail, confirmed sending-service acceptance and successful deletions. Android uses the same WebView implementation and its local notification cards are silent to avoid duplicate/premature cues. Initial mailbox snapshots are silent; queued, failed and unknown sends do not sound. This does not implement background push. Android device testing, signed release and production web deployment remain separate release gates.

## OTP verification read resilience — branch change

The verification endpoint retries only read-only identity, challenge and verification-key lookups with bounded per-attempt and total deadlines. Failed reads leave the code and its attempt count unchanged. OTP attempt updates, session creation, challenge claims and email delivery are never automatically retried. Fixed, non-sensitive diagnostic event names identify the unavailable step without recording credentials or code values. This addresses transient read failures but does not establish the cause of any particular live error. Confirm the exact deployed revision and have the authorized user test after release; no agent should access a human sign-in challenge or credentials.


## Gravatar avatars

- Email-based avatars use Gravatar's documented SHA-256 identifier: trim whitespace, lowercase the address, then hash with SHA-256. MD5 is not used.
- The browser requests only the hash-based image URL; the original email address is never placed in the URL. Requests use HTTPS, a bounded image size, `d=404`, lazy loading and `referrerPolicy=no-referrer`.
- A custom LeadMASTER image (if one is introduced later) should take precedence; currently the fallback is the existing account/contact icon or locally generated initials. A missing or blocked Gravatar never blocks the workspace.
- No API key, profile API, database column, migration, scheduled task or extra D1 read is required for avatar images. Profile enrichment is intentionally not enabled.
- The shared React dashboard covers web and the Android WebView companion; native Android business logic is unchanged.
- Tests: `test/gravatar.test.mjs`.

- Updated the Data Privacy Notice to explain Gravatar's hash-based image requests and the standard connection metadata the image provider may receive; privacy/legal review is required before production release.


## Persistent dashboard frame and content loading — branch change

- Keep the authenticated header, sidebar/navigation, profile controls and scroll frame mounted across all tab changes. The active view is the only content region that changes.
- Use one authenticated in-memory workspace snapshot across tabs; do not refetch all workspace collections simply because the user switches tabs or returns to a tab.
- During the first load, render an active-view skeleton in the content region instead of rendering a null loading view. While refreshing after a successful load, preserve the last good content and display a retry notice if the refresh fails.
- Use the shared LoadingOverlay component for viewport-centered blur/status behavior across the dashboard and utilities. X dismissal hides only the veil; the request continues. The veil disappears automatically when its owning operation returns to idle.
- Browser regression covers initial loading, failure/retry, retained content during refresh and tab switching without duplicate snapshot fetches. Tests use synthetic local responses. No backend, database, authentication or API contract change is required; the Android companion shares this responsive WebView surface, so no native source change is needed. Deployment and authenticated device acceptance remain separate.
