# Email automation

All emails come from **MAZAL**, hello@joinmazal.org, and are sent by Resend. Replies go to the team's Gmail inbox, gnclub.contactus@gmail.com.

| Email | When | Status |
| --- | --- | --- |
| Your free kit: a link to [/kit](../app/kit/page.tsx) (indicator, lessons, journal, money tracker) and the Discord steps | Right after someone claims the free package | On |
| 14 lessons and 3 community emails | Day 3 to day 48 | Saved in Resend, **switched off** |

**What they say:** the kit email is in [lib/kitMail.ts](../lib/kitMail.ts), the 17 others are in [emails/series.md](../emails/series.md).

| Day | Subject |
| --- | --- |
| 3 | same coin. two very different risks. |
| 6 | leverage doesn't raise your loss. size does. |
| 8 | posted at 11:09 pm. hit in 2 days. |
| 10 | the exit you never chose |
| 13 | four orders. one protects everything else. |
| 17 | you pay this before price even moves |
| 20 | the rule that decides who survives a bad week |
| 22 | one day, start to target |
| 24 | how much you buy is the real decision |
| 27 | your stop isn't a number. it's your idea. |
| 29 | you don't have to trade alone |
| 31 | wrong more often than right, and still ahead |
| 34 | bad trades are decided before you click |
| 38 | four losses in a row doesn't mean you're wrong |
| 41 | the trade after a loss is the dangerous one |
| 45 | if you can't write it down, it isn't a system |
| 48 | your journal knows something you don't |

**Left out for now**

- Day 1, "your kit is only half of it". It goes only to people who have not opened the Discord link, and we do not track that. The privacy page says so.
- Day 15, "members getting paid". It waits for the payout list.

## Switch the 17 emails on

Needs this repository on your computer, Node 24 or newer, and `RESEND_API_KEY` in `.env.local`.

1. Read them all in [emails/series.md](../emails/series.md).
2. Start them:
   ```
   npm run emails on
   ```

Only people who sign up after this get them. Everyone gets the series once, and never more than three emails in seven days.

## Switch them off

- **For new sign-ups only:** in Resend, open **Automations**, stop it and choose **Stop new runs**. People who are halfway get the rest.
- **For everyone, right now:** `npm run emails off`. People who are halfway get nothing more, also not when you switch the emails on again.

## Change a text or a day

1. Edit [emails/series.md](../emails/series.md).
2. `npm run emails` checks the texts, links, pictures and days.
3. `npm run emails save` puts them in Resend. Texts change right away, also while the emails are on.

Settle the days before you switch the emails on. After that they can only change once the emails are off for everyone, see above.

## Good to know

- **Limit:** Resend's free plan sends [100 emails a day](https://resend.com/docs/knowledge-base/account-quotas-and-limits). Each kit sign-up uses two, one to the person and one to the team, so about 50 sign-ups a day. After that, people are still saved, but they get no kit email and the team gets no copy with their answers. Upgrade Resend before a big post.
- **The list:** everyone who claims the kit is in Resend, under **Contacts**. Resend's free plan holds 1,000 of them.
- **One place per inbox:** ana.cruz@gmail.com and anacruz+kit@gmail.com are the same Gmail inbox, so that person is on the list once, as anacruz@gmail.com. An address with a plus sign at a company or school gets the kit but no place on the list, because nobody can tell which inbox it is.
- **Stopping:** every email has a stop link. Someone who stops gets no lesson emails again, even after a new sign-up. They still get the kit when they ask for it.
- **Lessons:** the page is [joinmazal.org/lessons](https://www.joinmazal.org/lessons). Search engines are asked to leave it out, because it is part of the kit.
