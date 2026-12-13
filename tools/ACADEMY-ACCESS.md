# Future memberships and preparation packs

**Decision for this release** · Every published route, paper, recording and answer remains available to guests. There is no sign-in, checkout, price, entitlement check or new personal data collection. The following is an engineering proposal. None of the tables or services below has been deployed.

## Product boundary

| Collection | Example stable content key | Version | Access now |
| --- | --- | --- | --- |
| Foundations | foundation/start-01 | 16.1 | Public |
| Guided course | lesson/B1-14 | 2.0.0 | Public |
| Academy challenge | module/b2-lab-5 | 1 | Public |
| Word | vocabulary/v10-lex-0003 | Edition 31 | Public |
| Scenario | scenario/rail-change/2 | Source revision | Public |
| Paper | mock/a1-13 | v19 | Public |

Keep local IDs and existing browser keys intact. The namespace above disambiguates IDs in a future server catalog. Store content revisions and attempt revisions separately. Treat the attempt key as immutable for a graded submission. Track answer-key corrections against their own revisions and keep the historical key available for review.

An optional future membership could include teacher feedback or new guided cohorts. A separately purchased preparation pack could include newly authored sets, timed modules, worked responses, examiner-style rubrics and a study calendar. Define provider, level, component, edition, author, rights, audio, level review, accessible transcript, permitted territories and expiration before release. Do not repackage existing free work behind a subscription. No prices or provider partnerships have been assumed.

## Server contract for a later launch

GitHub Pages hosts public assets. Anyone can read files shipped in the repository, including answer data. Keep private material in a separate, access-controlled server store. Never ship payment secrets, private packs or privileged keys to the browser. A hidden link cannot enforce access.

- A future public catalog can expose title, free sample, stable ID, revision, level, prerequisites, language, expected time and access category. Sign-in should be optional for the public catalog.
- Store accounts, content revisions, products, product-to-content mappings, purchases, time-bounded grants, revocations and payment events separately. Record the issuer and reason for a grant. Enforce one record per provider event and one grant per purchase or subscription period.
- Use a hosted identity provider and server-side sessions for opt-in features. Check ownership on every read and write. A private content request must resolve the authenticated user, resource revision and active grant before serving a short-lived URL or streaming the response. The client never issues grants.
- Use a hosted payment page. Verify signed provider events server-side, deduplicate retries, handle event reordering and reconcile refunds, payment failures, cancellation and expiration. Keep a minimal audit trail. A checkout success redirect alone cannot grant access.
- Make records private to the learner by default. Limit staff access by function. Document retention, export, deletion, backup restoration and incident response. Obtain an explicit choice before uploading drafts or recordings. Keep the option to practise locally without an account.

## Migration and acceptance

1. Continue opening schema 2 and 3 backups locally. Offer a readable preview of missing items, conflicts and invalid data before an optional account import. Require consent to upload. Preserve timestamps, level and revision keys. Never infer a purchase from a backup.
2. Merge by learner, stable ID and content revision. Preserve submitted attempts and the original exam deadline. Keep both drafts on conflict until the learner chooses. Make an import idempotent and reversible. Retain the source backup.
3. Test guest access to all current content during outages. Test a subscriber, an individual pack purchase, a different account, cancellation, refunds, expired links, duplicate events, offline use, storage denial, export and account deletion. Verify that public files contain no private material.
4. Require a reviewed rights register, German teaching and accessibility sign-off, applicable consumer and privacy review, tax and refund procedures and a support contact before accepting money. Verify current provider specifications before naming an exam format. Passing a practice exercise gives no official qualification.
5. Release in staging with payment test mode first. Roll back a future billing failure by disabling checkout, retaining the transaction ledger and preserving free study and previously granted access where possible. Never reset a learner’s history to remove a product.
