# Security Specification — Majlis (Discord-like Platform)

## 1. Data Invariants
1. A user cannot create or modify another user's public profile (`/users/{userId}`) or private PII (`/users/{userId}/private/{docId}`).
2. PII (`email`) is strictly isolated in `/users/{userId}/private/info` and readable only by the owning UID.
3. Unverified email accounts cannot perform write operations.
4. A user cannot self-assign `owner` or `admin` role when joining a server they do not own.
5. Channel reads, channel writes, message reads, message writes, and voice presence require active membership in `/servers/{serverId}/members/{request.auth.uid}`.
6. Only a server's `owner` or `admin` can create, edit, or delete channels, or pin/delete other members' messages.
7. Only the message author can edit message `content` (and only `content`, `edited`, `updatedAt`).
8. All timestamps (`createdAt`, `updatedAt`, `joinedAt`, `lastMessageAt`) must equal `request.time`.
9. Direct message threads and messages are accessible exclusively to UIDs in `participantIds`.
10. `/invites/{inviteCode}` permits exact-code `get` only; `list` is explicitly denied to prevent scraping.
11. All document IDs are validated with `^[a-zA-Z0-9_\-]+$` and bounded lengths.
12. Every `update` block wraps its branches with `isValid[Entity](incoming())` and `affectedKeys().hasOnly(...)`.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Identity Spoof (Profile)**: User A creates `/users/userB` with `{ uid: "userB", ... }`.
2. **PII Leak**: User A reads `/users/userB/private/info`.
3. **Self-Assigned Admin**: User B joins public server `srv1` with `{ role: "admin", ... }`.
4. **Shadow Field Injection**: User A posts message with extra key `{ isOfficial: true }`.
5. **Unverified Email Write**: Token with `email_verified: false` creates a server.
6. **Non-Member Channel Read**: User C lists `/servers/privateSrv/channels`.
7. **Timestamp Forgery**: User A posts message with `createdAt: Timestamp(2020-01-01)`.
8. **Author Spoof**: User A posts message with `authorId: "userB"`.
9. **Unauthorized Message Edit**: User B edits User A's message `content`.
10. **Invite Scraping**: User A runs `list` on `/invites`.
11. **Value Poisoning**: User A updates message `content` to a 5,000-character string.
12. **ID Poisoning**: User A writes to `/servers/` + 200-char ID with `$` and spaces.
