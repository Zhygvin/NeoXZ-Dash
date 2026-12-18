# NEOXZ Engineering Standard

Status: proposed repository baseline; adoption is enforced only where CI checks exist.

## 1. Source of truth

- Keep application source in version control; do not treat generated build output as source.
- Use the repository's declared package manager and commit its lockfile with every dependency change.
- Use `npm ci` in CI. Do not replace it with an unpinned install to bypass lockfile drift.
- Pin the Node.js major version in local development and CI. This repository currently targets Node.js 22 in CI.
- Avoid adding dependencies when a maintained platform or existing dependency already provides the capability.

## 2. TypeScript and JavaScript

- Prefer TypeScript for new application and server code.
- Keep runtime validation at trust boundaries; TypeScript types do not validate network input.
- Avoid `any`; use `unknown` and narrow values before use.
- Keep modules focused. Separate HTTP routing, domain logic, persistence, and external-service adapters.
- Do not introduce circular imports or import server-only modules into browser code.
- Use explicit return types for exported functions and public service interfaces where practical.

## 3. Frontend and Vite boundary

- Treat all code included in a Vite client bundle as public.
- Never place private API keys, signing secrets, service-account credentials, or privileged tokens in `VITE_*` variables or `define` substitutions.
- Browser code calls authenticated backend endpoints; backend services own privileged credentials and provider API calls.
- Keep build-time configuration separate from runtime server configuration.

## 4. API and backend

- Validate request bodies, query parameters, path parameters, and uploaded files at the API boundary.
- Return consistent JSON error envelopes with appropriate HTTP status codes; do not expose stack traces or secrets.
- Apply authentication and authorization per route and resource. Authentication alone does not imply permission to access every record.
- Use explicit timeouts, bounded retries, and idempotency for external calls and payment-related operations.
- Health endpoints must report observed checks. Never publish fixed percentages or claim an integration is connected without a successful probe.

## 5. Data integrity

- Clearly label fixtures, sample records, and simulations as synthetic.
- Do not represent mock payment, settlement, identity, compliance, or integration data as verified production evidence.
- Keep secrets out of source, logs, client bundles, issue comments, and test fixtures.
- Use migrations and documented schema changes for persistent data.

## 6. Security

- Default to least privilege and deny access unless explicitly authorized.
- Verify identity tokens using a maintained provider library where possible; validate issuer, audience, expiry, signature, and relevant account state.
- Enforce authorization on the server and in database rules; do not rely on hidden UI controls.
- Rate-limit authentication and expensive operations. Apply request-size limits and safe parsing.
- Do not log bearer tokens, session cookies, passwords, API keys, or full payment credentials.
- Treat prompt-injection filtering as defense-in-depth, not as a replacement for conventional authorization and input validation.

## 7. Quality gates

Every change should pass, in order:

1. Reproducible dependency installation (`npm ci`).
2. Formatting and lint checks.
3. TypeScript validation.
4. Unit and integration tests for changed behavior.
5. Production frontend and server builds.
6. Security review for authentication, authorization, secrets, payments, and data handling.

A skipped or unexecuted check is not a pass. CI must report the exact failed stage.

## 8. Change management

- Make changes on a feature or maintenance branch and submit a pull request.
- Keep pull requests scoped and explain behavior changes, risks, and test evidence.
- Do not merge or deploy a change solely because code generation completed.
- Record unresolved risks explicitly; do not label a control compliant, deployed, or verified without evidence.

## 9. Current repository remediation queue

- Regenerate and commit `package-lock.json` from the current `package.json`; the current lockfile root dependency declarations do not match `package.json`, causing `npm ci` to fail.
- Add an ESLint configuration and a real lint script. The existing `lint` script currently runs `tsc --noEmit`, while ESLint is installed but no root ESLint configuration was found.
- Split `lint` and `typecheck` into distinct commands once the ESLint parser/plugins are selected and locked.
- Audit the Vite client/server boundary in every repository, especially any `define` mapping of API-key environment variables.
- Replace static integration and production-health claims with observed probe results.
- Mark in-memory receipt and transaction fixtures as synthetic, or source them from verified backend records.
- Audit authentication, route-level authorization, Firestore rules, and secret storage before production use.
