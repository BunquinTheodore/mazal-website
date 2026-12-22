# The emails after the kit

Each email goes out on its day, counted from sign-up. Edit the text here, then run the steps in [docs/email-automation.md](../docs/email-automation.md). Every email also gets the logo and a stop link.

## end of every lesson

Want to see this applied on live charts? That's what the Mazal Discord is for.

**[join the discord](https://discord.gg/joinmazal)**

[More free lessons, in any order →](https://www.joinmazal.org/lessons)

MAZAL · joinmazal.org · @joinmazal

> Education only, not financial advice. Futures trading with leverage can lose money fast, including the money you put up.

## day 3: spot, futures, long and short

**Subject:** same coin. two very different risks.  
**Preview:** one of them can't liquidate you. the other can.

Hi,

Two people can buy the same coin at the same price and carry completely different risk. The difference is whether they're on spot or futures.

[![lesson slide: futures](../public/mail/1.1-03-futures.jpg)](https://www.joinmazal.org/lessons/1.1-spot-futures-long-and-short.pdf)

**On spot, the coin is yours.** It sits in your wallet. There's no leverage, so there's no liquidation. The catch is that you only profit when price rises.

**On futures, you never own the coin.** You trade a contract that tracks its price. That lets you profit from drops as well as rises, and use leverage. It also means a single loss can take your whole margin. If sizing a trade still feels like guesswork, stay on spot a little longer.

**Long or short.** A long bets the price goes up: you buy first and sell later. A short bets it goes down: you sell first and buy it back cheaper.

[![lesson slide: how a trade pays](../public/mail/1.1-06-how-a-trade-pays.jpg)](https://www.joinmazal.org/lessons/1.1-spot-futures-long-and-short.pdf)

**How a trade pays.** Direction decides the sign, and size decides how much it matters.
- Long: (exit − entry) × size
- Short: (entry − exit) × size

A 0.01 BTC long from 60,000 to 61,000 makes +10 USDT, minus fees.

**Quick test:** you short 0.1 ETH at 3,700 and close at 3,750. Profit or loss?
*A loss of 5 USDT. (3,700 − 3,750) × 0.1 = −5.*

[See the slides →](https://www.joinmazal.org/lessons/1.1-spot-futures-long-and-short.pdf)

**Spot or futures: which one are you trading right now?** Hit reply and tell me.

## day 6: leverage and margin

**Subject:** leverage doesn't raise your loss. size does.  
**Preview:** the misunderstanding behind most blown accounts.

Hi,

Most beginners believe 50x leverage means 50 times the risk. It doesn't, and once you see why, you'll trade it very differently.

**What leverage actually does.** It lets you control a big position while locking up only part of its value. That locked-up part is your margin:
`margin = position ÷ leverage`

[![lesson slide: the loss doesn't change](../public/mail/1.2-04-the-loss-doesnt-change.jpg)](https://www.joinmazal.org/lessons/1.2-leverage-and-margin.pdf)

**The loss doesn't change.** Take a 5,000 USDT position. If price moves 5% against you, you lose 250 USDT, at 5x, 10x or 50x. The only thing leverage changes is how much you put up: 1,000 at 5x, 500 at 10x, 100 at 50x.

So the real question is never "how much leverage?" It's "how big is my position?"

[![lesson slide: cross margin](../public/mail/1.2-06-cross-margin.jpg)](https://www.joinmazal.org/lessons/1.2-leverage-and-margin.pdf)

**Isolated or cross.** Isolated margin walls each trade off, so if one goes wrong, only that wall comes down. Cross margin draws every trade from one shared balance, which means one bad trade can empty the account. If you're starting out, use isolated.

**Quick test:** a 2,000 USDT position at 20x. How much margin is locked?
*100 USDT. 2,000 ÷ 20 = 100.*

[See the slides →](https://www.joinmazal.org/lessons/1.2-leverage-and-margin.pdf)

**What leverage do you usually trade with, and why that number?** Reply and tell me.

## day 8: ketsu called the drop

**Subject:** posted at 11:09 pm. hit in 2 days.  
**Preview:** Ketsu's BTC short, start to finish.

![Ketsu's BTC short: the call and the result](../public/mail/ketsu.jpg)

### 7.7x
his risk, at the target

On December 9, 2026, Ketsu posted a BTC short in the Discord. Everyone saw the three prices before the move.

- Entry: $50,650
- Stop: $51,250
- Target: $46,000, hit on December 11

He risked $600 per BTC to make $4,650. That is the part to learn: small risk, clear exit.

**[ask ketsu in discord](https://discord.gg/joinmazal)**

PS: You can ask him why he picked that stop.

> These are past results, before fees. Not every call wins, and yours can lose. Education only, not financial advice.

## day 10: liquidation and your stop

**Subject:** the exit you never chose  
**Preview:** your stop should always hit before this price does.

Hi,

Every futures trade has two possible exits for a loss: the one you choose, and the one the exchange chooses for you. This email is about making sure yours comes first.

**First, margin.** Margin is the money you lock up to open a futures trade (position ÷ leverage). The more leverage you use, the less margin you put up, and the less room you have before it runs out.

**Liquidation is the exchange's exit.** When losses eat through your margin, the exchange closes the trade for you. You don't pick that price. That's exactly why the stop loss exists.

[![lesson slide: more leverage closer liquidation](../public/mail/1.3-04-more-leverage-closer-liquidation.jpg)](https://www.joinmazal.org/lessons/1.3-liquidation-and-your-stop.pdf)

**It moves closer than you'd think.** At 5x, a move of about 20% against you liquidates the trade. At 10x it's about 10%, at 25x about 4%, and at 100x about 1%. Fees bring it a little closer still.

[![lesson slide: your stop comes first](../public/mail/1.3-05-your-stop-comes-first.jpg)](https://www.joinmazal.org/lessons/1.3-liquidation-and-your-stop.pdf)

**Your stop goes first.** Take a long at 60,000 with 10x leverage, a stop at 58,800, and liquidation around 54,000. Price reaches the stop first, so you take a small, planned loss.

If liquidation would hit before your stop, don't move the stop. **Lower the leverage.**

**Quick test:** long at 60,000, stop at 58,500, liquidation at 59,000. Is that safe?
*No. Liquidation hits first, so lower the leverage.*

[See the slides →](https://www.joinmazal.org/lessons/1.3-liquidation-and-your-stop.pdf)

**Have you ever been liquidated? What would you do differently now?** Hit reply. No judgment.

## day 13: four orders to know

**Subject:** four orders. one protects everything else.  
**Preview:** and most beginners place it too late.

Hi,

You only need four order types to run a trade properly. One of them matters more than the other three combined.

**Market or limit: speed or price.** A market order fills now, at whatever the best price is, and the price can slip. A limit order fills only at your price or better, and it may never fill at all. You rarely get both.

**Stop loss and take profit.** Set these once and the trade manages itself. The take profit closes it at your target. The stop loss closes it when you're wrong, and it's the one that protects everything else.

[![lesson slide: where each order sits](../public/mail/1.4-04-where-each-order-sits.jpg)](https://www.joinmazal.org/lessons/1.4-four-orders-to-know.pdf)

**Where each one sits.** On a long, the take profit is above the price, and the limit buy and stop loss are below it, with the stop at the bottom. On a short, everything mirrors.

[![lesson slide: on a short flip it](../public/mail/1.4-05-on-a-short-flip-it.jpg)](https://www.joinmazal.org/lessons/1.4-four-orders-to-know.pdf)

Here's the rule most people learn the expensive way: **the stop goes in before you confirm, not after.**

**Quick test:** you only want to buy if price drops to 3,600. Which order do you use?
*A limit order. It fills only at your price or better.*

[See the slides →](https://www.joinmazal.org/lessons/1.4-four-orders-to-know.pdf)

**Do you set your stop before you enter, or after?** Be honest, and reply.

## day 17: fees and funding

**Subject:** you pay this before price even moves  
**Preview:** why fees hit harder than you'd expect when you use leverage.

Hi,

There's a cost that hits every trade before the chart moves a single tick, and leverage makes it bigger than it looks.

[![lesson slide: trading fees](../public/mail/1.5-02-trading-fees.jpg)](https://www.joinmazal.org/lessons/1.5-fees-and-funding.pdf)

**Trading fees are charged on the full position.** That means the whole position, not your margin, and you pay when you open and again when you close. A 1,000 USDT position at an example 0.05% fee costs 0.50 each way, so 1.00 USDT in total. A limit order that waits on the book (maker) usually pays less than a market order (taker).

[![lesson slide: why fees feel bigger](../public/mail/1.5-04-why-fees-feel-bigger.jpg)](https://www.joinmazal.org/lessons/1.5-fees-and-funding.pdf)

**Here's where leverage bites.** Put up 20 USDT at 50x and you control 1,000 USDT. Opening and closing costs 1.00 USDT, which is 5% of your margin gone before the trade does anything.

**Funding is the quiet one.** Perpetual futures never expire. To keep their price in line with spot, longs and shorts pay each other a small fee every few hours. When the rate is positive, longs pay. When it's negative, shorts pay. If you're holding a trade for days, check the rate first, because it adds up.

**Quick test:** a 5,000 USDT position at a 0.05% fee. What does it cost to open and close?
*5 USDT. 2.50 each way.*

[See the slides →](https://www.joinmazal.org/lessons/1.5-fees-and-funding.pdf)

**Have you ever added up what fees cost you in a month?** Reply with your guess. Most people are surprised.

## day 20: the 2% rule

**Subject:** the rule that decides who survives a bad week  
**Preview:** two traders, the same five losses, very different endings.

Hi,

Two traders take the exact same five trades, and all five lose. One shrugs it off. The other is nearly finished. The only difference is how much they risked on each trade.

[![lesson slide: two traders](../public/mail/2.1-03-two-traders.jpg)](https://www.joinmazal.org/lessons/2.1-the-2-percent-rule.pdf)

**The numbers.** Both start with 100 USDT. The trader risking 2% per trade ends with 90.40. The one risking 20% ends with 32.80. Same trades, same market, a completely different week.

**The rule.** Pick the most you'll lose on one trade before you enter it, and keep it small and fixed. Most traders use 2–3%. On a 50 USDT account, 2% is 1.00 USDT.

[![lesson slide: the recovery math](../public/mail/2.1-04-the-recovery-math.jpg)](https://www.joinmazal.org/lessons/2.1-the-2-percent-rule.pdf)

**Why it matters more than it looks.** Every loss makes the climb back steeper:
- lose 10%, and you need +11% to recover
- lose 20%, and you need +25%
- lose 50%, and you need +100%
- lose 80%, and you need +400%

Small risk turns a losing streak into a dent instead of a crater.

**Quick test:** you're down 50%. What gain gets you back?
*+100%. You have to double what's left.*

[See the slides →](https://www.joinmazal.org/lessons/2.1-the-2-percent-rule.pdf)

**How much do you risk per trade right now? Give me the actual number.** Hit reply.

## day 22: yoichi saw it first

**Subject:** one day, start to target  
**Preview:** How Yoichi read SPACE before it dropped.

![Yoichi's SPACE short: the call and the result](../public/mail/yoichi.jpg)

### 7.8x
his risk, at the target

He posted the short on December 14, 2026 at 3:25 pm. The target hit the next day. Here is how he got there:

- Daily chart: which way is price going?
- 4-hour chart: did it just take out a high?
- 5-minute chart: wait for the entry, then set the stop

Big chart first, small chart last. You can copy that habit today.

**[ask yoichi in discord](https://discord.gg/joinmazal)**

PS: Post your own chart and ask for feedback.

> These are past results, before fees. Not every call wins, and yours can lose. Education only, not financial advice.

## day 24: position sizing

**Subject:** how much you buy is the real decision  
**Preview:** the formula that makes every loss exactly what you planned.

Hi,

Most traders spend hours on where to enter and seconds on how much to buy. It should be the other way around, because your size is what decides whether a loss stings or does real damage.

**The formula:**
`position size = risk ÷ (entry − stop)`
Your risk is the most you'll lose on the trade. Entry − stop is your stop distance.

**Four steps, in the same order every time:**
1. Risk = account × 2%
2. Stop distance = entry − stop
3. Size = risk ÷ stop distance
4. Margin = size × entry ÷ leverage

[![lesson slide: the setup](../public/mail/2.2-04-the-setup.jpg)](https://www.joinmazal.org/lessons/2.2-position-sizing.pdf)

**Let's run one.** You have a 50 USDT account, risking 2%, which is 1.00 USDT. You short ETH at 3,700 with a stop at 3,750, a stop distance of 50. Your size is 1.00 ÷ 50 = **0.02 ETH**. If the stop hits, you lose 1.00 USDT plus fees, and nothing more.

[![lesson slide: the final check](../public/mail/2.2-07-the-final-check.jpg)](https://www.joinmazal.org/lessons/2.2-position-sizing.pdf)

**Leverage comes last.** That's a 74 USDT position: 14.80 USDT of margin at 5x, or 7.40 at 10x. The loss at your stop is identical either way. Then run the final check. At 10x, liquidation sits around 4,070, which is beyond your 3,750 stop, so you're clear to enter.

You don't need to do this by hand. The calculator in your Trading Kit runs it in seconds → [phone](https://docs.google.com/spreadsheets/d/1mOEC0Zyhi-00n9R4Efhti00vfSrYHBy-NzOcpVcqEig/copy) or [computer](https://docs.google.com/spreadsheets/d/16XPMYkUNJwU-FgKw1QCh-BJNMbMjMRPpqM8WcSGhMQY/copy)

**Quick test:** a 100 USDT account at 2%. Long BTC at 60,000, stop at 59,000. What size?
*0.002 BTC. 2 ÷ 1,000.*

[See the slides →](https://www.joinmazal.org/lessons/2.2-position-sizing.pdf)

**Do you size from your stop, or by feel?** Reply and tell me.

## day 27: where to put your stop

**Subject:** your stop isn't a number. it's your idea.  
**Preview:** why "2% below entry" is the wrong way to place it.

Hi,

A stop loss is an order that closes your trade at a price you pick in advance. Most people pick that price the wrong way.

[![lesson slide: where the stop goes](../public/mail/2.3-03-where-the-stop-goes.jpg)](https://www.joinmazal.org/lessons/2.3-where-to-put-your-stop.pdf)

**Your stop marks where your idea is proven wrong.** It isn't a random percentage below your entry. On a short, that's usually just past the last swing high: if price breaks that high, your reason for the trade is gone. You exit small and move on.

[![lesson slide: wider stop smaller size](../public/mail/2.3-04-wider-stop-smaller-size.jpg)](https://www.joinmazal.org/lessons/2.3-where-to-put-your-stop.pdf)

**A wider stop means a smaller size, not more risk.** Your size is risk ÷ stop distance. Say you short ETH at 3,700, risking 1.00 USDT. With a stop at 3,750, the distance is 50 and the size is 0.02 ETH. With a stop at 3,800, the distance is 100 and the size is 0.01 ETH. Your risk doesn't move.

**Once you're in, the stop moves one way only.** Moving it toward profit to protect gains is fine. Moving it away so the loss "isn't real yet" is how small losses turn into big ones.

**Quick test:** same risk, but your stop is twice as far away. What happens to your size?
*It halves. Your risk stays the same.*

[See the slides →](https://www.joinmazal.org/lessons/2.3-where-to-put-your-stop.pdf)

**Where did you put your last stop, and why there?** Hit reply. I'm curious.

## day 29: come meet the community

**Subject:** you don't have to trade alone  
**Preview:** Four weeks in. Come meet everyone.

![Mazal members at an event](../public/mail/community.jpg)

### 60+
events so far

You've been with us for four weeks. Learning is easier with other people, so here is a simple plan.

- Join one live session this week
- Bring one trade, good or bad
- Leave knowing what to fix

**[find this week's live session](https://discord.gg/joinmazal)**

PS: New here? Say so. Everyone was.

> Education only, not financial advice.

## day 31: risk to reward

**Subject:** wrong more often than right, and still ahead  
**Preview:** you don't need a high win rate. you need this.

Hi,

What if you could be wrong on 6 trades out of 10 and still finish ahead? You can, and the math is simpler than you'd expect.

[![lesson slide: risk to reward](../public/mail/2.4-02-risk-to-reward.jpg)](https://www.joinmazal.org/lessons/2.4-risk-to-reward.pdf)

**Risk to reward.** 1R is what you lose if your stop is hit. Set your target twice as far away as your stop, and a win pays +2R. That's **1:2**: one win covers two losses.

[![lesson slide: you don't need to win often](../public/mail/2.4-03-you-dont-need-to-win-often.jpg)](https://www.joinmazal.org/lessons/2.4-risk-to-reward.pdf)

**The win rate you actually need** just to break even, before fees:
- at 1:1, you need to win 50%
- at 1:2, you need 33%
- at 1:3, you need 25%

**Here's how that plays out.** You take 10 trades at 1:2 and only 4 of them win. Those 4 wins make +8R, the 6 losses cost −6R, and you finish **+2R**.

This is why chasing a higher win rate is often the wrong goal.

**Quick test:** at 1:3, what win rate breaks even?
*25%. One win pays for three losses.*

[See the slides →](https://www.joinmazal.org/lessons/2.4-risk-to-reward.pdf)

**What risk to reward do you aim for on most trades?** Reply with your ratio.

## day 34: your trading plan

**Subject:** bad trades are decided before you click  
**Preview:** five rules to set while you're calm.

Hi,

By the time you're in a trade, it's too late to decide your rules. Fear and hope are already doing the thinking. The fix is to decide everything while you're calm.

[![lesson slide: 5 rules to start with](../public/mail/3.1-03-5-rules-to-start-with.jpg)](https://www.joinmazal.org/lessons/3.1-your-trading-plan.pdf)

**Five rules to start with:**
1. Risk 2% per trade.
2. Size = risk ÷ stop distance.
3. Daily limit: 3 trades, or stop at −5%.
4. Weekly limit: down 10%? Take a break.
5. Set your stop before you confirm.

**Your losing streak plan.** Decide today what you'll do on your worst day:
- After 2 losses: slow down and re-read your plan.
- Down 5% for the day: stop for the day.
- Down 10% for the week: take a break and review.
- The next day: same size, and no doubling up.

[![lesson slide: write your plan](../public/mail/3.1-06-write-your-plan.jpg)](https://www.joinmazal.org/lessons/3.1-your-trading-plan.pdf)

**Write it down.** Your account, your risk per trade, your max trades a day, your daily stop and your setup. Keep it where you can see it while you trade.

**Quick test:** you're down 5% today and a great setup is forming. Do you take it?
*No. The daily limit is the plan.*

[See the slides →](https://www.joinmazal.org/lessons/3.1-your-trading-plan.pdf)

**Which of these 5 rules is hardest for you to keep?** Hit reply and tell me.

## day 38: one trade means nothing

**Subject:** four losses in a row doesn't mean you're wrong  
**Preview:** the math behind losing streaks, and why most people quit too early.

Hi,

Four losses in a row feels like proof that you're doing something wrong. Most of the time, it's just math. One term first: 1R is the amount you risk on one trade.

[![lesson slide: think in many trades](../public/mail/3.2-02-think-in-many-trades.jpg)](https://www.joinmazal.org/lessons/3.2-one-trade-means-nothing.pdf)

**Think in batches, not single trades.** Picture 20 trades where half win +2R and half lose −1R. The batch finishes at +10R. But somewhere in the middle, it loses 4 in a row. Quit there, and you never see the +10R.

**Streaks are normal.** At a 50% win rate, there's about a **48% chance** of a run of 4 or more losses somewhere in 20 trades. That's a coin flip. Small, fixed risk exists for exactly this.

[![lesson slide: grade the process](../public/mail/3.2-04-grade-the-process.jpg)](https://www.joinmazal.org/lessons/3.2-one-trade-means-nothing.pdf)

**Grade the process, not the result.** The only question that counts is whether you followed your plan.
- Plan kept, trade won: you earned it.
- Plan kept, trade lost: still a good trade.
- Plan broken, trade won: you got lucky. This is the most dangerous one, because it teaches a bad habit.
- Plan broken, trade lost: find the rule you broke.

**Quick test:** you broke your plan and the trade won. Good trade?
*No. It rewards a bad habit.*

[See the slides →](https://www.joinmazal.org/lessons/3.2-one-trade-means-nothing.pdf)

**What's the longest losing streak you've traded through?** Reply. You're not the only one.

## day 41: trading traps and the reset

**Subject:** the trade after a loss is the dangerous one  
**Preview:** how one loss quietly turns into five.

Hi,

The losing trade usually isn't what hurts you. The trade you take right after it is.

**Four traps cost traders more than any bad setup:**
- **FOMO:** chasing a candle that already moved. *Fix: no setup, no trade.*
- **Revenge trading:** trading to win back a loss. *Fix: step away for 15 minutes.*
- **Overtrading:** taking trades out of boredom. *Fix: set a daily trade limit.*
- **Moving the stop:** widening it so the loss isn't real yet. *Fix: stops only move in your favor.*

[![lesson slide: the emotion loop](../public/mail/3.3-04-the-emotion-loop.jpg)](https://www.joinmazal.org/lessons/3.3-trading-traps-and-the-reset.pdf)

**The loop.** A loss leads to anger, anger leads to a revenge trade, a revenge trade leads to a bigger size, and a bigger size leads to a bigger loss. Then it starts again. You break it with **fixed size**: the same risk after a loss as before it.

[![lesson slide: after a loss reset](../public/mail/3.3-05-after-a-loss-reset.jpg)](https://www.joinmazal.org/lessons/3.3-trading-traps-and-the-reset.pdf)

**The 15-minute reset.** Close the chart and walk away for 15 minutes. Log the trade: did you keep your plan or break it? Re-read your plan. Then take the next setup at the same size, or call it a day. Fifteen minutes can save the rest of your week.

**Quick test:** three losses in a row. What changes about your size?
*Nothing. Same risk, every trade.*

[See the slides →](https://www.joinmazal.org/lessons/3.3-trading-traps-and-the-reset.pdf)

**Which of the four traps gets you most often?** Hit reply. Naming it is half the fix.

## day 45: build your system

**Subject:** if you can't write it down, it isn't a system  
**Preview:** six decisions that separate a system from a feeling.

Hi,

Here's a test: can you write down exactly how you trade? If not, you're not trading a system. You're trading a feeling.

[![lesson slide: the six decisions](../public/mail/4.1-02-the-six-decisions.jpg)](https://www.joinmazal.org/lessons/4.1-build-your-system.pdf)

**A system is six decisions,** made the same way on every trade: setup, entry, stop, target, size and review. Write all six down and you have something you can repeat, measure and improve.

**Keep the chart clean.** Five indicators give you five opinions, and conflict, not an edge. Start with price and key levels, then add 2–3 tools at most, each with its own job.

**Master one setup.** Repeat it until it's boring, because boring is where consistency lives. Add a second only once the first is consistent.

[![lesson slide: think in r](../public/mail/4.1-06-think-in-r.jpg)](https://www.joinmazal.org/lessons/4.1-build-your-system.pdf)

**Think in R, not money.** 1R is what you lose when your stop is hit. A loss is −1R, and a target twice as far away is +2R. It reads the same on a 50 USDT account or a 50,000 one.

**Quick test:** a 50 USDT account, risking 2%. What is 1R?
*1 USDT. 50 × 2% = 1.*

[See the slides →](https://www.joinmazal.org/lessons/4.1-build-your-system.pdf)

**Can you describe your setup in one sentence? Try it in a reply.**

## day 48: measure and improve

**Subject:** your journal knows something you don't  
**Preview:** the one number that shows whether your trading works.

Hi,

Your last 20 trades already know whether your system works. The question is whether you've asked them. One term first: 1R is the amount you risk on one trade.

[![lesson slide: an example](../public/mail/4.2-03-an-example.jpg)](https://www.joinmazal.org/lessons/4.2-measure-and-improve.pdf)

**Expectancy** is your average result per trade, in R:
`win% × average win − loss% × average loss`
With a 40% win rate, +2R wins and −1R losses: 0.4 × 2 − 0.6 × 1 = **+0.2R per trade**. Over 50 trades, that's about +10R. Above zero means your system has an edge. The journal in your Trading Kit works it out for you → [phone](https://docs.google.com/spreadsheets/d/1mOEC0Zyhi-00n9R4Efhti00vfSrYHBy-NzOcpVcqEig/copy) or [computer](https://docs.google.com/spreadsheets/d/16XPMYkUNJwU-FgKw1QCh-BJNMbMjMRPpqM8WcSGhMQY/copy)

**Review every trade.** Trade, grade, learn, repeat. Once a week, ask yourself three questions: what went well, what should I fix, and did I follow my plan?

**Copy or own.** Following analyst calls is fine. Understanding why they work is the point.

[![lesson slide: pre trade checklist](../public/mail/4.2-06-pre-trade-checklist.jpg)](https://www.joinmazal.org/lessons/4.2-measure-and-improve.pdf)

**Before every trade:**
- My setup is on the chart
- My stop is set before I confirm
- My size comes from my fixed risk
- Futures: liquidation sits past my stop
- I'm not chasing a loss

If one box is unchecked, skip the trade.

**Quick test:** 40% win rate, +2R wins, −1R losses. Expectancy?
*+0.2R per trade.*

[See the slides →](https://www.joinmazal.org/lessons/4.2-measure-and-improve.pdf)

**Do you keep a trading journal? What has it taught you so far?** Hit reply.
