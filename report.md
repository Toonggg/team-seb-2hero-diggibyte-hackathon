# What we found in the conversation data, and what we plan to build

For review before hack day (1 Dec). Written 2026-11-28.

**What we need from you:** ten minutes on the questions at the end. We mainly want to know which findings a general manager would care about, and which are unrealistic for a real card business.

## Read this first

- The data is synthetic: 4,747 customer-service conversations over 12 weeks (7 Sep to 29 Nov 2026), across private cardholders, corporate cardholders and corporate administrators.
- All counts below are rough keyword matches on the transcripts. They show what a tool could surface. They are not facts about the bank.
- Weeks are ISO weeks of 2026. Week 40 starts on 28 Sep.

## Incidents we found

| Weeks | Customers | What happened | Size and outcome |
|---|---|---|---|
| 39–41, again 45–48 | Private | Letter about the annual fee rising (Gold 525 → 588 kr from 1 Nov). A second wave when the fee appears on the November invoice | ~99 contacts, satisfaction 2.9 of 5, ~14 cancellations |
| 40–42 | Private | Spendwise 5.12.0 on Android: BankID login loops back to the start. Fixed in 5.12.1 | ~75 contacts |
| 42–45 | Private | Renewed cards delayed at the card supplier, during autumn-break travel | ~94 contacts, 41% solved first time (normal 64%) |
| 43–48, rising | Private | Phone scam: a fake "Eurocard security department" gets customers to approve BankID. Mostly customers aged 51+ | ~75 contacts, ~23 had already approved |
| 44–48, rising | Private | In-app notice that the minimum payment becomes 5% of the debt from 10 Dec. Every caller carries a balance | ~72 contacts, growing from 6 to 24 a week |
| 47–48 | Private | Black Week: purchases interrupted at the approval step | ~54 contacts |
| 47 | Private | Temporary credit-limit increases no longer offered; customers sent to a full application | ~16 contacts |
| 39–41 | Corporate cardholders | Hotel and car-hire deposits declined because the card is close to its limit | ~63 contacts, 24% solved first time |
| 43–44 | Corporate cardholders | AirPlus app 4.8.0: receipt uploads fail on iPhone. Fixed in 4.8.1 | ~28 contacts |
| 40–42 | Corporate admins | KYC/AML update forms: BankID signing, deadlines, cards blocked when missed | ~86 contacts |
| 42–43 | Corporate admins | Portal login codes not arriving for international companies | ~9 contacts, a third escalated |
| 45–48 | Corporate admins | New billing-file version breaks customers' import | ~51 contacts |
| 46–47 | Merchants | Payout delays | ~20 contacts, none solved first time, 35% escalated |

Three things stand out:

- **Most incidents were started by the company itself:** letters, app releases, policy changes, forms.
- **The agent-chosen contact codes hide them.** The Black Week contacts are spread over four different codes.
- **Knowing is not the gap; acting is.** Agents called the login bug a "known fault" on day one, yet the chatbot and phone menu kept sending customers through for three more weeks.

## Patterns outside the incidents

1. **New agents resolve far less.** Agents with under six months' tenure solve 41% of contacts first time, against about 72% for others. The gap is widest on fraud (16% vs 48%) and declined purchases (33% vs 81%).
2. **The phone menu has no option for a declined purchase.** About 190 of the 317 private calls that pressed "other" were declined purchases.
3. **Changes collided in week 40.** The fee letter, the Android release and the KYC forms landed together. Private phone wait went from about 4 minutes to over 7.
4. **Customers asking for credit are turned away.** About 103 private customers asked for a higher limit, often at the point of need. Only half were resolved.
5. **Complaints may be under-recorded.** About 75 transcripts contain complaint wording; 46 of those are coded as complaints. This is our weakest number.

## What we plan to build

- **An incident view** that detects issues from the transcripts and shows, for each one, the cost (hours, repeat contacts, satisfaction, cancellations), who is affected, and an owner.
- **A replay of the 12 weeks** showing when each incident could have been acted on, ending with what is coming: the 10 Dec minimum-payment change.
- **Drafted actions for a human to approve:** a known-fault message for the chatbot and phone menu, a scam warning for the targeted age group, a limit reminder before travel.
- **A short list of fixes that need no AI,** such as the phone-menu option and routing new agents away from fraud calls.

## Questions for you

1. Which three findings would a general manager care about most?
2. Which findings are unrealistic, or already solved in a real card business?
3. Is "most incidents are caused by our own changes" a message the business would recognise, or would it land badly?
4. Is there a shared calendar of planned letters, releases and policy changes today? Who owns it?
5. Can the bank message customers proactively (scam warnings, limit reminders before travel)? What approval or compliance steps apply?
6. When agents know about a fault, how does that reach the chatbot and phone menu today, and how long does it take?
7. Is routing by agent experience realistic, or do staffing rules prevent it?
8. How are complaints defined and recorded? Would under-recording be a real regulatory concern?
9. What cost per contact or per agent hour should we use for the business case?
10. Is anything missing that you would expect a tool like this to show?
