/**
 * Verification checklist for Dear 2027 Firestore security rules.
 * Run with @firebase/rules-unit-testing against the Firebase Emulator Suite:
 *   firebase emulators:exec "npx tsx firestore.rules.test.ts"
 */
export const dirtyDozenCases = [
  { name: 'Shadow field injection on wish create', expected: 'PERMISSION_DENIED' },
  { name: 'Pre-inflated reactionCount on wish create', expected: 'PERMISSION_DENIED' },
  { name: 'Oversized message (>500 chars) or invalid wishId', expected: 'PERMISSION_DENIED' },
  { name: 'Hidden status escalation on create', expected: 'PERMISSION_DENIED' },
  { name: 'Public edit of message or starColor', expected: 'PERMISSION_DENIED' },
  { name: 'Reaction count increment without matching reaction doc', expected: 'PERMISSION_DENIED' },
  { name: 'Duplicate reaction replay with same visitorId', expected: 'PERMISSION_DENIED' },
  { name: 'Unverified admin email spoofing', expected: 'PERMISSION_DENIED' },
  { name: 'Unauthorized visitor read/list of /reports', expected: 'PERMISSION_DENIED' },
  { name: 'Client-forged createdAt timestamp', expected: 'PERMISSION_DENIED' },
  { name: 'Invalid YouTube video ID scheme injection', expected: 'PERMISSION_DENIED' },
  { name: 'Self-promotion write to /admins/{uid}', expected: 'PERMISSION_DENIED' },
] as const;

export const allowedFlows = [
  { name: 'Visitor reads approved wishes via where(status == "approved")', expected: 'ALLOWED' },
  { name: 'Visitor creates valid approved/pending wish with serverTimestamp()', expected: 'ALLOWED' },
  { name: 'Visitor atomically creates reaction + increments reactionCount by 1', expected: 'ALLOWED' },
  { name: 'Visitor files report against existing wish', expected: 'ALLOWED' },
  { name: 'Verified admin approves/hides/deletes wishes and edits /settings/event', expected: 'ALLOWED' },
] as const;
