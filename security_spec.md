# Security Specification: Earnify Platform

## Data Invariants
1. A user can only access their own wallet balance and personal details (email).
2. A task completion must strictly result in the reward amount defined in the task document.
3. Wallet balances can only be incremented, never directly set to arbitrary values by the client (though the current implementation uses `hasOnly(['walletBalance'])`, it should ideally use `increment()`). *Note: Firestore rules can't easily enforce `increment()` logic without `getAfter`, but we can check the delta.*
4. Referral codes are immutable once set.

## The Dirty Dozen Payloads (Audit)
1. **Identity Spoofing**: Attempt to create a user profile for another UID. (Blocked by `isOwner(userId)`)
2. **Balance Injection**: Attempt to create a user with ₹1,000,000. (Blocked by `walletBalance == 0` on create)
3. **Task Price Inflation**: Complete a ₹50 task but claim ₹5,000. (Blocked by `get()` check on task reward)
4. **Email Scraping**: Attempt to `get()` another user's document to see their email. (Currently OPEN - needs fix)
5. **Rating Manipulation**: Attempt to rate another user's performance. (Not implemented yet, but need rules if added)
6. **Double Spending**: (Handled by app logic + document uniqueness if we use taskId as ID, but currently we use `addDoc`)
7. **Orphaned Completions**: Submit a task completion for a non-existent task. (Blocked by `get()` returning null)
8. **Shadow Field Injection**: adding `isAdmin: true` to user profile. (Blocked by `hasOnly` on update)
9. **History Tampering**: deleting or updating a `completed_task` record. (Blocked by lack of update/delete rules)
10. **Referral Theft**: changing your `referredBy` to a different user after signup. (Blocked by lack of update rule for `referredBy`)
11. **Mass Listing**: querying all `completed_tasks` across all users. (Blocked by `resource.data.userId == request.auth.uid`)
12. **ID Poisoning**: Using a 1MB string as a userId. (Blocked by `isValidId`)

## Patches Needed
- Restrict `get` on `/users/{userId}` to `isOwner(userId)`.
- Enforce immutability of `uid` and `email` during updates.
