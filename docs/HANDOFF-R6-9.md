# R6.9 — missed raid loot

- Branch `build-r6-9`, one commit on top of R6.6 (`32443a5618249eae5f78c20276e77a04d99168b7`).
- Visible label `12i-integrated-6-r6-9`. Service-worker cache `ddd-v26-12i-integrated-6-r6-9`.
- Not deployed. No Firestore rules, no database, auth, or account changes. No `raids/*` writes from this feature. Jacob's art is unchanged.
- New file: `public/raidloot1.js`, loaded last (after `build66.js`). `away1.js` is not on this tree.

## What changed

`raidloot1.js` adds a "🎁 Raid loot to claim" block at the top of Reports (All tab only, hidden while selecting). Up to five rows, then "+N more". Each row uses the existing monster image and escaped place text. No finder, no map link.

`claim9` re-reads `wl_p`, refuses a flag that is already set, and refuses while email sync is not `saved`/`following` or while linked devices disagree. A disagreeing device shows the disabled warning, the escaped reason, and "💾 Open Save". The notice path, the Reports sheet, and the 📬 pop-up all go through the same claim. Closing the pop-up returns to Reports. A finished card shows "✅ Loot claimed" and the button is disabled.

The first claim on any device of one character wins. `adoptProfile` (outermost, this file loads last) keeps `P.raidLoot` only for the same character outside a login. Logins and account clashes drop the previous character's flags. The three `v26i.js` copy sites union `raidLoot` after the existing field copy. `forceFields` is untouched (3 added lines, 0 deletions).

A won nest whose `endsAt` is more than 24 hours ago skips `purgeZone` for that claim. A nest inside 24 hours still purges. `window.purgeZone` is restored if the inner claim throws.

## §1.8 note (pre-existing, unchanged)

`auth12` email sign-in uses `applyCanon`. A PIN login with no saved copy only renames `P`. Neither calls `adoptProfile`, so this file's adopt wrapper does not run on those paths. They fail closed: there is no local flag to carry onto a different account.

## Oracle

ORACLE `32443a5` on port 8779 (a worktree of R6.6). Not the fallback.

L2/L3 record deltas. For the Warden, `lvl: 2` means two levels gained (level 1 → level 3) and `xp: 17` is the stored remainder, not an absolute level of 2. Tank remainder is 50 at level 1 (`lvl` delta 0). Gear on the direct `raidClaim` path, re-seeded with mulberry32(1) on both pages: Warden Skull Helm (rarity 2) and Work Boots (rarity 4); tank Tire Greaves (rarity 2). Resources match the oracle (Warden scrap 192 / fuel 48 / parts 36; tank scrap 36 / fuel 6 / parts 7).

## Tests

Local `tests/r6-9-raidloot.js` against 8767, viewport 390×844. Log `/tmp/r69-local.log`. ALL PASS.

- L1–L21 and L23 PASS.
- L22 SKIP. This build is not stacked on R6.8.
- L21 records XP before and after undo. Not scored as a double-loot failure.

Two-device `tests/two-device/t-raidloot1.js` on the fake Firestore (8790) and the game on 8767. Log `/tmp/r69-d.log`. ALL PASS.

- D1, D3, D4, D7, D11, D13 PASS on a real phone + computer pair where noted below.
- D2 PASS, two runs (Keep-this run and Keep-that run). Both resolved with the computer following the phone. The conflict picker did not appear, so neither button was clicked. Each page's immediate claim: level 3, stored XP 17, inventory +2, flag set. The server save has one flag, inventory +2, trophy +1, card +1, the Warden resource delta, and no new `raids/d2` write. Stored server XP was 18 (the live session ticked +1 after the claim returned). Gear names were not compared: `save()` on the firebase path draws `Math.random` during the claim, so the names are not the isolated oracle's Skull Helm / Work Boots.
- D12 PASS via the unchanged suites: `s13.js` ALL PASS (`/tmp/r69-s13.log`), `s17-stale-forced-save.js` PASS (`/tmp/r69-s17.log`).

Unchanged suites, game on 8767:

- `tests/r6-7-xp.js` ALL PASS.
- `tests/r1-reports.js` ALL PASS.
- `tests/r1-oldsave.js` ALL PASS.
- `tests/r6-6-fixes.js` functional checks PASS (exit 0). The harness also logged `SCENARIO FAIL` because it tried to write `/home/claude/scr/r66-landmark.png`, a path that does not exist here. The four product assertions passed and there were 0 page errors.

## Deviations

- The adopt wrapper strips the pre-claim keys from the post-adopt result when the character is not the same, unless the incoming save already has that key. `SYNC26.merge` and the stage2 adopt copy local `raidLoot` onto `P` before this wrapper runs. A plain `Object.assign` of the pre flags last would put the old character's flags back. The strip is what makes L23 (b)–(f) actually drop them.
- D8 keeps the flag on a same-name cloud adopt (carry rule: your own older save, same name, unknown remote account). The row does not come back, and a second claim is refused. The spec's D8 sentence that "Keep that" restores the row is the older wording.
- The fights filter is the Attacks tab in `reports1.js`. There is no tab labeled Fights. The block hides on every tab other than All.
- D5, D6, D8, D9, and D10 run as in-page checks on one signed-in phone (real `adoptProfile`, the sync gate, and `claim9` / `raidClaim`). They are not a second PIN-linked browser. D7's three-line `v26i.js` diff is from git. The union result is evaluated in the page.
- D9 checks that `claim9` is refused while sync13 state is `offline`, and that the notice path still records one flag. It does not walk the sync13 offline stash through a reconnect.
- L22 is skipped until R6.8 is stacked on this commit.
