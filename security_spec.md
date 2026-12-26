# PULSE Friends & Study Comparison Security Specification

## 1. Data Invariants
1. **No PII Exposure**: Email addresses live strictly under `/users/{uid}/private/account` and are readable/writable only by `request.auth.uid == uid`. Public profiles never include emails, passwords, or credentials.
2. **Exact-Match Lookups Only**: `publicProfiles`, `friendCodes`, and `usernames` disallow `list` queries so attackers cannot scrape the user directory.
3. **Privacy-Respecting Sharing**: Each user controls `shareTotalTime`, `shareSubjects`, and `allowRequests`. Outgoing client writes zero out unshared stats before saving.
4. **Friend Request Integrity**: Requests can only be sent from `request.auth.uid` to a distinct existing user with `allowRequests == true`, starting strictly in `status == 'pending'`.
5. **Mutual Friendship Atomicity**: A `/friendships/{friendshipId}` document can only be created when the referenced `/friendRequests/{requestId}` is simultaneously updated to `status == 'accepted'` by the request's recipient (`toUid == request.auth.uid`) in the same atomic batch.
6. **Immutable Ownership & Timestamps**: `uid`, `fromUid`, `toUid`, `memberA`, `memberB`, and `createdAt` are immutable; timestamps must equal `request.time`.

## 2. Dirty Dozen Attack Payloads (All Expected: `PERMISSION_DENIED`)
1. Unauthenticated read on `/publicProfiles/alice`.
2. Unauthenticated write on `/friendRequests/a_b`.
3. `list` scraping query on `/publicProfiles` by a signed-in user.
4. Shadow field injection (`isAdmin: true`) in `/publicProfiles/{uid}` create.
5. Identity spoofing: creating `/friendCodes/PULSE-AAAA` with `uid` set to another user.
6. Email spoofing / PII read: reading `/users/alice/private/account` as `bob`.
7. Self-request: creating `/friendRequests/bob_bob` with `fromUid == toUid`.
8. State shortcutting: creating `/friendRequests/bob_alice` directly with `status: 'accepted'`.
9. Sender self-accepting: updating `/friendRequests/bob_alice` to `status: 'accepted'` as `bob` (`fromUid`).
10. Unsolicited friendship: creating `/friendships/alice_bob` without an accepted `friendRequest`.
11. Poisoned ID / oversized string: setting `displayName` to 500 chars or invalid ID characters.
12. Fake client timestamp: setting `updatedAt` to a client-forged past timestamp instead of `request.time`.
