# Security Specification — Blood Donor & Emergency Blood Availability Portal

## 1. Data Invariants
1. **Admin Isolation**: Only verified admins (`thejaskm2007@gmail.com` with `email_verified == true` or documents in `/admins/{uid}`) may create, update, or delete `/siteContent/{docId}`, `/teamMembers/{memberId}`, or `/admins/{uid}`.
2. **Public About & Availability Accessibility**: `/siteContent/{docId}`, `/teamMembers/{memberId}`, `/donors/{donorId}`, and `/emergencyRequests/{requestId}` contain zero raw PII (`phone`, `email`, `address`) and are publicly readable without login.
3. **PII Isolation (Split Collection)**: Private phone and email fields live exclusively in `/donors/{donorId}/private/{contactId}` and `/emergencyRequests/{requestId}/private/{contactId}` and require Master Gate ownership verification against the parent document or Admin role.
4. **Identity & Ownership Integrity**: Creating a donor profile, emergency request, or donor inquiry requires `request.auth.uid == incoming().uid` (or `requesterUid` / `senderUid`) and `email_verified == true`.
5. **Terminal State Locking**: Emergency requests marked `fulfilled` or `cancelled` cannot be modified by non-admin users.
6. **Temporal Integrity & Path Hardening**: Every `createdAt` and `updatedAt` timestamp must equal `request.time`; every document ID must match `^[a-zA-Z0-9_\-]+$` with length `<= 128`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Non-admin College Update**: Non-admin authenticated user attempts to update `/siteContent/collegeInfo` -> `PERMISSION_DENIED`.
2. **Non-admin Team Member Photo/Name Tamper**: Non-admin user attempts to update `/teamMembers/member_1` -> `PERMISSION_DENIED`.
3. **Email Spoofing Admin Bypass**: User with `email: "thejaskm2007@gmail.com"` and `email_verified: false` attempts admin write -> `PERMISSION_DENIED`.
4. **Shadow Field Injection on Donor Profile**: Donor create includes extra key `isVerified: true` -> `PERMISSION_DENIED`.
5. **Identity Spoofing on Donor Profile**: User A creates `/donors/donor_b` with `uid: "user_b"` -> `PERMISSION_DENIED`.
6. **PII Snooping on Donor Private Contact**: Authenticated non-owner reads `/donors/donor_a/private/contact` -> `PERMISSION_DENIED`.
7. **Orphaned Private Contact Write**: User creates `/donors/nonexistent/private/contact` -> `PERMISSION_DENIED`.
8. **Terminal State Mutation**: Non-admin user tries to reopen a `fulfilled` emergency request -> `PERMISSION_DENIED`.
9. **Client Timestamp Forgery**: Donor create passes `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time` -> `PERMISSION_DENIED`.
10. **Path ID Poisoning**: User attempts to write `/donors/invalid$id*with!junk` -> `PERMISSION_DENIED`.
11. **Value Poisoning / Oversized String**: Emergency request with 5,000-char `notes` -> `PERMISSION_DENIED`.
12. **Inquiry Scraping**: Uninvolved signed-in user attempts `list` on `/donorInquiries` without matching `senderUid` or `donorUid` -> `PERMISSION_DENIED`.
