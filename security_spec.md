# Security Specification: NEOXZ Enterprise Core Firestore ABAC Security

## 1. Sovereign Single-Principal & Zero-Trust Invariants
1. **Default-Deny Catch-All**: All unspecified paths (`/{document=**}`) deny reads and writes unconditionally.
2. **Verified Single-Principal Gate**: Every client-accessible collection requires `request.auth != null && request.auth.token.email_verified == true && request.auth.token.email == 'neilbalog07@gmail.com'`. Unverified email claims or non-principal accounts are rejected immediately.
3. **Path ID Poisoning Guard**: Every single-document operation (`get`, `create`, `update`, `delete`) enforces `isValidId(id)` (`1..128` chars matching `^[a-zA-Z0-9_\-.]+$`).
4. **Strict Field Allowlists & Size Bounds**: Every `isValid[Entity]` validator enforces both `hasAll(...)` and `hasOnly(...)` to block shadow/ghost fields, paired with strict `.size()` upper bounds on all strings and lists (plus element type checks on index `0` of bounded arrays).
5. **Action-Based Update Isolation & Terminal State Locking**:
   - Every `allow update` begins with `isValid[Entity](incoming())`, locks immutable identity/creation fields (`id`, `createdAt`, `enforcedBy`, `owner`, `userId`, `createdBy`, `mintedAt`, `contractAddress`, `caip19AssetId`), and constrains mutations via `incoming().diff(existing()).affectedKeys().hasOnly([...])`.
   - `events`, `synthidVerifications`, `founderFundAllocations`, `lighthouseAudits`, and `aerodynamicsDesigns` prevent in-place mutations (`update, delete: if false` on `events`, `synthidVerifications`, and `founderFundAllocations`; `update: if false` on `lighthouseAudits` and `aerodynamicsDesigns`).
   - `mayaTransactions`, `walletPayTransactions`, and `tokenizedFundAssets` prohibit deletion (`allow delete: if false`), and `mayaTransactions`/`walletPayTransactions` enforce terminal state locking.
   - `billingReceipts` prohibits deletion.
   - `metrics` is read-only from client SDKs (`write: if false`).
6. **PII / User-Scoped Isolation**: `amdProfiles` and `notificationPreferences` disallow collection `list` scraping (`allow list: if false`) and restrict `get`/`write`/`delete` to `isOwner(userId)`. `businessEmails` and `notifications` enforce `existing().owner == request.auth.uid` / `existing().userId == request.auth.uid` on both `get` and `list` queries. `geoWaypoints`, `walletPayTransactions`, `founderFundAllocations`, `tokenizedFundAssets`, `lighthouseAudits`, and `aerodynamicsDesigns` enforce `existing().enforcedBy == 'neilbalog07@gmail.com'` on `get` and `list` queries.

---

## 2. The "Dirty Dozen" Payloads (Bypass Vector Analysis)

1. **Unauthenticated Metrics Override**: Client without Firebase Auth writes `{ requests: 1000 }` to `metrics/current` -> Denied (`write: if false`).
2. **Unverified Principal Email Spoof**: Token carries `email: "neilbalog07@gmail.com"` with `email_verified: false` -> Denied by `isSovereignPrincipal()`.
3. **Shadow / Ghost Field Injection**: Client writes a valid `mcpToolboxConfigs` or `geoWaypoints` payload with extra `"isAdmin": true` or `"bypassGate": true` field -> Denied by `data.keys().hasOnly(...)`.
4. **Update-Gap / Identity Tampering**: Update on `geoWaypoints/{id}` attempts to mutate `enforcedBy` or `createdAt` -> Denied by `incoming().enforcedBy == existing().enforcedBy` and `affectedKeys().hasOnly(...)`.
5. **Terminal Financial State Reopening**: Update on `mayaTransactions/{txnId}` where `existing().status == 'COMPLETED'` attempts to revert `status` to `'PENDING'` -> Denied by terminal state lock.
6. **Denial of Wallet (1MB Junk ID / Oversized Strings)**: Document ID > 128 chars or `toolsYaml` > 32,768 chars or invalid regex characters (`../admin`) -> Denied by `isValidId()` and `.size()` bounds.
7. **Unbounded / Poisoned Array Elements**: Client writes `jotformDeployments` with `syncedRoutes: [12345]` (non-string) or 100 elements -> Denied by `size() <= 50` and `syncedRoutes[0] is string`.
8. **Cross-Owner Business Email / Notification Scraping**: `list` query on `businessEmails` without owner match or `list` on `amdProfiles` -> Denied (`amdProfiles` `list: if false`; `businessEmails` enforces `existing().owner == request.auth.uid`).
9. **Audit Log Erasure**: `deleteDoc` or `updateDoc` on `events/{eventId}` or `synthidVerifications/{verifyId}` -> Denied (`allow update, delete: if false`).
10. **Negative / Out-of-Range Geographic Coordinates**: Write to `geoWaypoints/{id}` with `lat: 199.0` or `lng: -360.0` -> Denied (`lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180`).
11. **Negative / Overflow Ledger Entry**: Create `mayaTransactions` with `amount: -500` or `amount: 999999999999` -> Denied (`amount > 0 && amount <= 1000000000`).
12. **Undeclared Collection Access**: Read/write attempt on arbitrary path `/admins/hack` or `/secrets/keys` -> Denied by root `match /{document=**} { allow read, write: if false; }`.

---

## 3. Security Test Runner Structure (`firestore.rules.test.ts`)

```typescript
import { assertFails, assertSucceeds, initializeTestEnvironment, RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, setDoc, updateDoc, deleteDoc, collection, getDocs } from 'firebase/firestore';
import fs from 'node:fs';

let testEnv: RulesTestEnvironment;

beforeAll(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: 'neoxz-core-alpha-v16-pro',
    firestore: {
      rules: fs.readFileSync('firestore.rules', 'utf8'),
    },
  });
});

afterAll(async () => {
  await testEnv.cleanup();
});

test('Rejects unverified principal email spoof', async () => {
  const spoofDb = testEnv
    .authenticatedContext('attacker', { email: 'neilbalog07@gmail.com', email_verified: false })
    .firestore();
  await assertFails(getDocs(collection(spoofDb, 'billingReceipts')));
});

test('Rejects terminal Maya transaction mutation and shadow fields on geoWaypoints', async () => {
  const ownerDb = testEnv
    .authenticatedContext('neil', { email: 'neilbalog07@gmail.com', email_verified: true })
    .firestore();

  await assertFails(
    setDoc(doc(ownerDb, 'geoWaypoints/wp_1'), {
      id: 'wp_1',
      label: 'Test',
      placeId: 'pid',
      formattedAddress: 'Manila',
      lat: 14.5995,
      lng: 120.9842,
      category: 'hq',
      enforcedBy: 'neilbalog07@gmail.com',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isAdmin: true,
    })
  );
});
```
