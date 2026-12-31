# Security Specification — Dear 2027

## Data Invariants
1. A public wish must be created with `reactionCount == 0`, `reportCount == 0`, `lastReactionId == ''`, and `createdAt == updatedAt == request.time`.
2. A public wish message must be between 2 and 500 characters; shadow/unknown fields are rejected via `hasAll` + `hasOnly`.
3. Public wish listing only returns documents with `status == 'approved'`. Hidden, rejected, and pending wishes are only readable by verified admins.
4. A reaction document at `/wishes/{wishId}/reactions/{reactionId}` requires `reactionId == visitorId`, an existing approved parent wish, and an atomic batch update incrementing `reactionCount` by exactly `1` while setting `lastReactionId` to `reactionId`.
5. Public callers cannot directly edit wish message text, star coordinates, moderation status, or delete wishes.
6. Reports are write-only for visitors (referencing an existing wish) and readable/listable/updatable/deletable strictly by verified admins (`email_verified == true` and bootstrapped admin email or `/admins/{uid}` document).
7. Event settings (`/settings/event`) are publicly readable for countdown synchronization and writable strictly by verified admins.
8. All timestamps are enforced against `request.time`. All IDs match `^[a-zA-Z0-9_\-]+$` with max lengths enforced.
9. No IP addresses, emails, or personal identifiers are stored in public collections (`wishes`, `reactions`, `visitor_sessions`).

## Dirty Dozen Adversarial Payloads
1. **Shadow Field Injection on Wish Create**: Adds `isFeatured: true` or `role: 'admin'` -> Rejected by `hasOnly`.
2. **Pre-inflated Reaction Count**: Creates wish with `reactionCount: 9999` -> Rejected (`reactionCount == 0`).
3. **Oversized Message / ID Poisoning**: 2KB wish message or 1.5KB wish ID -> Rejected by `isValidId` and `.size() <= 500`.
4. **Status Escalation on Create**: Creates wish with `status: 'hidden'` or arbitrary `'featured'` -> Rejected (`status in ['approved', 'pending']`).
5. **Unauthenticated Wish Edit**: Modifies `message` or `starColor` on an existing wish -> Rejected (public update allows only `reactionCount`, `lastReactionId`, `updatedAt`).
6. **Reaction Count Double-Bump**: Updates `reactionCount` by `+2` or without creating a matching reaction doc -> Rejected by `existsAfter` and `+1` check.
7. **Duplicate Reaction Replay**: Reuses an existing `reactionId` -> Rejected by `!exists(...)` and reaction `create` failure.
8. **Spoofed Admin Email**: Signed-in user with matching email string but `email_verified: false` -> Rejected by `request.auth.token.email_verified == true`.
9. **Unauthorized Report Read/Scrape**: Visitor attempts `list` on `/reports` -> Rejected (`isAdmin()`).
10. **Forged Timestamp**: Submits `createdAt` in 1999 or 2099 -> Rejected (`createdAt == request.time`).
11. **Invalid YouTube Video ID Injection**: Submits `youtubeVideoId: "javascript:alert(1)"` -> Rejected by regex `^(|[a-zA-Z0-9_\-]{11})$`.
12. **Self-Admin Promotion**: Signed-in visitor writes `/admins/{ownUid}` -> Rejected (`isAdmin()`).
