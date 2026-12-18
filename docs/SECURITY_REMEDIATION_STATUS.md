# Security remediation status

## Authentication

- Privileged backend sessions require a Firebase ID token.
- The backend verifies the token signature and project claims before issuing a session.
- A caller-supplied email, public nonce, Origin header, or optional access key is not accepted as proof of identity.
- The legacy synthetic/passwordless admin path is disabled. Use the verified Google/Firebase sign-in flow.

## Financial and wallet operations

- Seeded treasury balances, token supplies, transaction records, and allocations have been removed from the live state response.
- Payment-option generation, payment confirmation, treasury transfers, token minting, and wallet ingestion fail closed.
- A wallet signature or arbitrary RPC response is not treated as proof of payment.
- Live operations must remain disabled until a trusted provider integration or on-chain receipt verifier validates chain, contract, token, recipient, amount, confirmations, and replay protection, and persists an auditable ledger record.

## Validation still required

- Run dependency installation, TypeScript validation, and production build in CI.
- Add automated authentication tests for missing, malformed, expired, wrong-project, unverified-email, and valid Firebase tokens.
- Add payment tests proving that unverified signatures and synthetic transaction identifiers cannot change balances or produce a successful settlement.
- Review Firestore rules and server-side authorization before production release.
- Rotate any credential found to be a real secret in repository history; rotation must be performed with the relevant provider and cannot be completed by a source-code change.

This branch is a safety remediation, not a production deployment. Financial operations are intentionally unavailable until a verifiable settlement adapter is implemented.
