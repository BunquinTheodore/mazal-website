# ManyChat: reply to comments and send the kit by DM

**What it does.** Someone comments **KIT** on the "everyone here started as a beginner." post. ManyChat replies under the comment and sends one DM with the link to joinmazal.org.

**Before you switch it on:** the DM promises the kit by email. The live site does not send the kit yet, only a welcome email. Set everything up now, but go live after the kit email works.

**Who can do it:** someone with full control of the Mazal Facebook Page and the login of the Mazal Instagram account. About 30 minutes. ManyChat's button names can differ a little from the ones here.

## 1. Use the free plan

The [free plan](https://help.manychat.com/hc/en-us/articles/25800197498652-Free-plan) is enough to start. It covers Instagram and Facebook together, up to 4 automations (you need two) and **25 people a month**. Messages may carry ManyChat's name.

After 25 people, [new ones get no answer](https://help.manychat.com/hc/en-us/articles/26788419978780-Mobile-Subscriptions) until the next month starts. That is why the caption in step 6 also names the website. When you need more, [Essential](https://help.manychat.com/hc/en-us/articles/25800276116508-Essential-plan) covers 250 people for $17 a month.

## 2. Connect the accounts

1. In Instagram, make sure Mazal is a **professional account** linked to the Mazal Facebook Page, and that access to messages is allowed.
2. Sign up at [manychat.com](https://manychat.com) with a team email, not a personal one.
3. In ManyChat, open **Settings > Channels** and connect **Instagram** and **Facebook Messenger**.

Help: [connect Instagram](https://help.manychat.com/hc/en-us/articles/14281290924444-How-To-Connect-Instagram-to-Manychat).

## 3. Instagram automation

1. **Automations > New Automation > Start from scratch.**
2. Trigger: Instagram, **comments on a post or reel**. Choose **a specific post** and pick the "everyone here started as a beginner." post.
3. Comments must include the keyword `KIT`. To answer every comment instead, leave the keyword filter off, but that uses up the 25 people faster.
4. Turn the **public reply** on and add all three, so they rotate:
   ```
   sent! check your messages.
   ```
   ```
   just messaged you the link. check message requests too.
   ```
   ```
   done. the kit link is in your dms.
   ```
5. Add one message with this text:
   ```
   hi! here's your free trading/investing kit (tools + guides). pop in your email and we'll send it over. education only, trading can lose you money.
   ```
6. Add one button, `get the free kit`, that opens:
   ```
   https://www.joinmazal.org/?utm_source=instagram&utm_medium=comment&utm_campaign=kit
   ```

Help: [Instagram comments trigger](https://help.manychat.com/hc/en-us/articles/14281316989724-Instagram-Post-and-Reel-Comments-trigger).

## 4. Facebook automation

Make a second automation with the same steps and texts. Two things change:

- Trigger: Facebook, **comments on a post**. Pick the post from the **Published posts** tab.
- Button link:
  ```
  https://www.joinmazal.org/?utm_source=facebook&utm_medium=comment&utm_campaign=kit
  ```

Help: [Facebook comments trigger](https://help.manychat.com/hc/en-us/articles/14281386567836-Facebook-Comments-Trigger).

## 5. If they write back

Meta allows **one** DM per comment, within seven days. You can only send more after the person answers.

| They ask | Reply |
| --- | --- |
| Is it free? | `yes, the kit is free. no deposit needed.` |
| What's inside? | `a google sheet with a position calculator, a trade journal and a stats dashboard, plus 14 short lessons.` |
| I didn't get the email | `check spam first. still nothing? tell us here and a team member will help.` |
| Anything about a trade, a coin or money | Hand over to a team member. Never give trade advice. |

Never ask for a password, a seed phrase or a wallet.

## 6. Test before the main post

Use an old post with few comments. Comment from an account that is not an admin.

- [ ] `KIT`, `kit` and `Kit` each get one public reply and one DM.
- [ ] A comment without the word gets nothing.
- [ ] The button opens joinmazal.org on a phone.
- [ ] It works on both Instagram and Facebook.

Then point both automations at the main post, press **Set Live**, and add this line to the post's caption:

```
comment KIT for the free trading/investing kit (tools + guides), or get it at joinmazal.org.
```

To stop, switch the automation off in ManyChat.
