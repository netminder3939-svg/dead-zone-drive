# R6.8 — While you were away

Stacked on R6.9 (`56daad07c4d929613d71bd5104c38f0f6a771da7`).

- Branch `build-r6-8`.
- Visible label `12i-integrated-6-r6-8-9`. Service-worker cache `ddd-v26-12i-integrated-6-r6-8-9`.
- Not deployed. No Firestore rules, database, auth, or account changes. Jacob's art is unchanged.
- `public/away1.js` loads after `build66.js`. `public/raidloot1.js` still loads last.
- The one new save key is `P.away1` (`{a, s}`), written only when sync13 is already about to write. `localStorage['wl_away1_off']='1'` turns the whole feature off, including that stamp.

## What changed

A "While you were away" card collects defense rows, marches, allowlisted report lines, outpost results, and three news keys after an absence of at least 2 hours. The first open with no local key and no stamp shows a catch-up of up to 24 hours. Eight lines, then "+ N more → Reports". The 💀 Raid won line opens Reports, because R6.9 is on this build. Nothing on the card claims loot.

`card1.js` gained the away1 queue branch, `cardFront1` (front items are never trimmed; the 13th ordinary item is the oldest one and is dropped), and `cardHold1`. While the hold is on, the 📬 bar is hidden. A 90 second watchdog inside the existing bar timer clears a hold that away1 did not release.

## Harness

Option 2. Tests install `AWAY1.useQueue` before page scripts. `AWAY1.now`, `AWAY1.sched`, and `AWAY1.pump` drive the gate. `Date.now` follows that clock so the 1.5 second tap rule and the watchdog agree with it. The game's Leaflet timers are left alone.

## Tests that passed

`tests/r6-8-away.js` (`/tmp/r68-away.log`): B1–B9, T4, T5, T18, F1, F10, T22b. ALL PASS.

`tests/r6-8-rest.js` (`/tmp/r68-rest.log`): T12, T13, T14, T17, T21 (clock back, and 7 h 20 m), T23, T24, T25, T27, T30 short absence, F4, D12, D15 hide revert. ALL PASS.

`tests/r1-cards.js`: ALL PASS.

Stacked R6.9 local suite `tests/r6-9-raidloot.js`: L1–L23 including L22. ALL PASS. Oracle remains R6.6 `32443a5` on port 8779. L19 allows `away1` and this run added no key.

Stacked R6.9 two-device suite `tests/two-device/t-raidloot1.js` (`/tmp/r68-d69.log`): D1–D11 and D13. ALL PASS. D11 added no key on this run. D12 was already green on the R6.9 build (`s13.js`, `s17-stale-forced-save.js`) and was not re-run here.

## T22b

Machine: `cursor`.

Seeded save length 798,223 characters, filled with report text (mulberry32(1)), not tiles.

Hard assert: gated `profile13()` calls over 10 fake minutes = 4, under the cap of 41.

Soft budget: median 1.1 ms, p95 1.4 ms. The 100 ms budget is not flagged.

With `lastWrite` left frozen, the heartbeat slot takes over after 60 seconds, so the gated stringify ran in the first minute and the rest of the 10 minutes did not call `profile13()`.

## Not covered by an automated run

These spec cases were not executed as their own scripts: T1, T2, T3, T6, T7, T8, T9, T10, T11, T15, T16, T19, T20, T22, T26, T28, T29, T30 (b)(c)(d), F2, F3, F5, F6, F7, F8, F9, D1–D11, D13, D14, D14b, and the adopt-in-gap / Slot 2 parts of D15. D15's hide revert of an unwritten heartbeat stamp did pass on a stubbed sync13.

## Deviations

- A brand-new character with no rows at the decision does not open the gate. Rows created later in that same boot are not turned into a catch-up card. A first open that already has rows still shows the card (F1, F4). This is what keeps `tests/r1-cards.js` on the previous queue behavior.
- The minute unit is a non-breaking space (`7 h 20 m`) so the existing miles pass does not rewrite "20 m" into feet.
- R6.9's own deviations (adopt strip, D8 keeps the flag, Attacks tab, D5–D10 in-page) are unchanged. See `docs/HANDOFF-R6-9.md`.
