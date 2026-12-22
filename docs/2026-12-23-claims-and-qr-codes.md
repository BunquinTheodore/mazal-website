# Payout and signals claims off the site, QR codes covered

2026-12-23. The payout totals and the signals offer stay off the site until the team signs them off. QR codes on member certificates are covered.

## What changed

| Where | Before | Now |
| --- | --- | --- |
| Homepage, proof page | "or ₱6.4 million+ in prop firm payouts for our members.", "$100K+ prop firm payouts" | Removed |
| Homepage, certificates heading | "$100K+ in payouts." | "prop firm certificates." |
| Homepage, benefits | "trading signals from our top analysts" | Removed |
| Homepage, benefits | "discord access, where signals are posted" | "discord access" |
| Homepage, benefits | "merch drops and giveaways" | Split in two, so the phone grid has no gap |
| Homepage, claim list | "trading signals and discord access" | "discord access" |
| Homepage, FAQ | "how do the signals work?" | Removed |
| Homepage, FAQ | "Any signal can lose." | "Any trade can lose." |
| `/upskill` | "500+ crypto signals", "100 TP hits" | Removed |
| `/join` | "Premium winning trade signals" | Removed |
| Sign-up email | "the signals, the live sessions and the giveaways" | "the live sessions and the giveaways" |
| `public/brand/img` | 20 certificates with a QR code | Code covered with a flat block |

## Not changed

- The BingX lines in the homepage FAQ and on `/join`.
- `app/page.tsx` still mentions signals, but visitors never see it: `/` serves `public/brand/index.html`.

## Bringing a claim back

The old wording is in commit `f0b035a`. Restore only the line that was signed off. Cover the QR code on every new certificate before adding it.
