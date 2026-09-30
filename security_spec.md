# Security Specification: NEOXZ Enterprise Core Firestore ABAC Security

## 1. Data Invariants
1. **Metrics Invariant**: Metrics document must be a singleton read-only for standard users; only the system/admin can update current performance metrics.
2. **System Audit Trail (Events)**: System events are write-once, immutable after creation. Users cannot delete or modify historical logs.
3. **Maya Transactions (Ledger)**: Financial transactions must be write-once or state-locked once completed. Only system operations can generate or transition PENDING statuses.
4. **AMD Profiles**: AMD developer profiles must be linked to the current user's authenticated ID. No user can read, create, or update another user's AMD hardware configurations or profile metrics.

---

## 2. The "Dirty Dozen" Payloads (Bypass Vector Analysis)

1. **Unauthenticated Metrics Override**: Write to `metrics/current` without credentials.
2. **Identity Spoofing (AMD Profiles)**: Create `amdProfiles/user_abc` with a payload where `username` or `developerId` represents another node, while authenticated as `user_xyz`.
3. **Ghost Fields Injection**: Write an AMD Profile with undocumented `isAdmin: true` or `isVerified: true` attributes inside the map.
4. **Historical Event Alteration**: Modify an event ID `EVT-001` to tamper with system status from 'Failure' to 'Success'.
5. **Ledger Forgery (Maya Transaction Create)**: Directly write a completed Maya transaction to `mayaTransactions/txn_999` with status `COMPLETED` from the client side without paying.
6. **Denial of Wallet (Huge String ID)**: Attempt to read or write a document in `amdProfiles/` using a 10KB junk-character ID string to exhaust system resources.
7. **Temporal Deception (Future Timestamp)**: Send an AMD profile where `ingestedAt` is set to a future date instead of matching `request.time`.
8. **PII Exposure (Blanket Reads)**: Issue a blanket collection query on `amdProfiles` without a `where` constraint, aiming to scrape all developer records.
9. **Event Log Erasure**: Delete an event log document as a non-admin user to hide malicious operations.
10. **State short-circuiting on Transactions**: Directly update a Maya transaction from `PENDING` to `COMPLETED` without undergoing appropriate handshake protocols.
11. **Negative Amount Ledger Entry**: Create a Maya transaction with an amount of `-100000000` to manipulate financial indices.
12. **Self-assigned Admin Status**: Add a document to `admins/` under the current user's UID to elevate privileges.

---

## 3. Security Test Runner Structure (`firestore.rules.test.ts`)

```typescript
import { assertFails, assertSucceeds, initializeTestEnvironment, RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, setDoc, getDoc, deleteDoc } from 'firebase/firestore';

let testEnv: RulesTestEnvironment;

beforeAll(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: "neoxz-core-alpha-v16-pro",
    firestore: {
      rules: require('fs').readFileSync('firestore.rules', 'utf8')
    }
  });
});

afterAll(async () => {
  await testEnv.cleanup();
});

test('Dirty Dozen #1: Prevent Unauthenticated Metrics Override', async () => {
  const unauthedDb = testEnv.unauthenticatedContext().firestore();
  await assertFails(setDoc(doc(unauthedDb, 'metrics/current'), { requests: 1000 }));
});

test('Dirty Dozen #2: Prevent Identity Spoofing (AMD Profiles)', async () => {
  const aliceDb = testEnv.authenticatedContext('alice').firestore();
  await assertFails(setDoc(doc(aliceDb, 'amdProfiles/bob'), {
    username: 'bob_dev',
    developerId: 'AMD-9134-Bob',
    level: 'Sovereign',
    reputation: '99',
    primaryGpu: 'RDNA3',
    ingestedAt: new Date().toISOString()
  }));
});
```
