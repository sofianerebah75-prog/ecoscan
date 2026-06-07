# Security Specification & "Dirty Dozen" Threat Model
## Project: ECOSCAN RE2020

### 1. Data Invariants
- A **User** config document (`/users/{userId}`) can only be created, read, or modified by the authenticated user whose `uid` equals `{userId}`.
- A **Project** document (`/projects/{projectId}`) must belong to a single `ownerId` which must match the creator's logged-in `uid`.
- Non-owners cannot read, write, update, or delete other users' projects.
- Critical project parameters (e.g., `ownerId`, `createdAt`) are immutable after creation.
- Strict validation must be enforced on all string inputs (maximum length constraints) and object structures (limiting arrays of material inputs to prevent Denial of Wallet storage abuse).

---

### 2. The "Dirty Dozen" Payloads (Threat Vectors)

1. **Identity Spoofing (Project Creation)**: Attempting to create a project with another user's ID as `ownerId`.
2. **Identity Spoofing (Project Update)**: Attempting to edit an existing project and changing `ownerId` to hijack/reassign the document space.
3. **Ghost Field Injection (User Profile)**: Attempting to modify a user document by appending unauthorized fields, like `isAdmin: true` or custom system roles.
4. **Unauthenticated Query / Leak**: Attempting to query the entire list of `/projects` collection without specifying an owner check in the query.
5. **Denial of Wallet (ID Poisoning)**: Attempting to create a project with a 1MB string as the Document ID.
6. **Denial of Wallet (Array Abuse)**: Attempting to save a project with 10,000 sub-items in the `materials` array to exceed memory/document storage limits.
7. **Privilege Escalation (Tier hijacking)**: Attempting to self-upgrade from `free` to `enterprise` by writing `"enterprise"` directly to their own user profile document.
8. **Malicious Value Poisoning**: Injecting unsafe floats or extremely large negative integers as `surfaceArea` or material `quantity` to disrupt French RE2020 calculator outputs.
9. **Creation Timestamp Spoofing**: Supplying a historic or future date in the client-payload as the `createdAt` value instead of using the true server timestamp.
10. **Null ID Bypass**: Attempting to supply a null, blank, or wild character string (`#`, `@`, `%`) as the project identifier.
11. **State Bypassing (Unlocked Reports)**: Writing to `/users/{userId}` to list reports they haven't purchased or unlocked via true premium checkout flows.
12. **Blind Write / Orphaned Records**: Attempting to create a project without establishing a valid user config first.

---

### 3. Verification Plan
These cases will be mitigated mathematically by a strict zero-trust `firestore.rules` containing helper validations constraints, `affectedKeys().hasOnly()`, and owner ID matches.
