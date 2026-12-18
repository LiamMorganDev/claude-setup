---
name: bills-review
description: Household bills, insurance and subscriptions review. Scans Gmail for renewals and contract ends, keeps a private bills ledger and household profile (local markdown + a private Google Sheet copy), adds calendar reminders, researches deals, and gets like-for-like quotes (car/home insurance, broadband, energy, mobile) in the app's browser pane. Use for "check my bills", "what's renewing", "get me a car/home insurance quote", "save money on bills", "/bills-review".
---

# /bills-review

Find what's renewing, what it costs, and a cheaper like-for-like option. **Never buy, switch, cancel, sign or send anything.** Stop at quotes, reminders and a recommendation; the user acts. Email drafts (haggle/cancel) only when the user asks, and never sent.

## Data

Source of truth: `~/.claude/bills/` (private: never commit, never copy into this repo).

| File | Holds |
|---|---|
| `profile.md` | household facts forms ask for (people, DOBs, kids, jobs, salaries, licences/claims, car, house, accounts) plus **quote preferences** (payment frequency, telematics, extras): apply them to every quote. Each section has `Confirmed: YYYY-MM-DD` |
| `bills.md` | ledger: bill, provider, full ref, cost, renew/end date, notes; cancelled items; quote history |
| `quotes/<YYYY-MM-DD>-<type>-<site>.md` | each quote run: basis, assumptions entered, results |
| `notes.md` | Sheet ID, Artifact URL, site learnings (login URLs, form quirks) |

Copies (refreshed at the end of every run, full refs included, private to the user):
- **Google Sheet** "Bills" (ID in `notes.md`), tabs `Ledger`, `Quotes`, `Profile`. Create it on first run if missing; never share it.
- **Artifact** (URL in `notes.md`): a Data dashboard reading the Sheet live, showing monthly/annual totals, a category bar, a treemap of every bill, needs-attention cards, a 5-year timeline and the full ledger. Private.
  Ledger tab columns: Bill, Provider, Ref, Cost, Renews / ends, Notes, **£/mo** (number, monthly equivalent), **Category** (Home, Debt, Utilities, Insurance, Car, Subscriptions, Kids, Other), **Status** (Action, Watch, OK, Cancelled, None). Keep the last three filled on every sync: the dashboard charts from them.

### Saving facts (goal: never re-type the same form answer twice)
- Any household fact the user gives that a future quote/form could need goes into `profile.md` immediately, then into the Sheet `Profile` tab at the end of the run.
- Set that section's `Confirmed:` date to today when the user gives or confirms it.

### Staleness: confirm before use

Before using a section in a form or a recommendation, check its `Confirmed:` date. If it's older than the limit below, ask (AskUserQuestion, batched) "still true?". Show the saved value, so one click confirms it.

| Section | Stale after |
|---|---|
| Names, DOBs, UK residency | never |
| Jobs, employment, salaries, maternity/leave | 6 months |
| Kids (count, ages, childcare) | 6 months |
| Licences, claims, convictions, medical | 6 months |
| Car (mileage, value, mods, parking, use) | 6 months |
| Address, ownership, house details | 12 months |
| Accounts / login URLs | never |

Facts marked "assumed" are always confirmed before they're entered as a declaration.

## Rules
- Browser: the app's own pane (T3: `preview_*` tools via ToolSearch). The user logs in themselves; never ask for passwords.
- All questions via AskUserQuestion, batched (max 4). Ask only for what `profile.md` lacks or what is stale.
- Like-for-like first: copy cover level, excess, NCD, drivers and extras from the current policy page before quoting.
- Flag every assumption entered on a form (it's a declaration) and record it in the quote file.
- Calendar: one event per action, with steps, links and refs in the description; popup at the start and 1 h before.
- Gmail scan covers the user's own inbox only; bills in a partner's name get added by hand when mentioned.
- This SKILL.md is public: no names, refs, numbers, IDs or URLs of private docs here.

## Run
1. **Load** `profile.md`, `bills.md`, `notes.md`. Flag stale sections.
2. **Scan** Gmail for every existing and new bill, subscription, contract, insurance, direct debit, free trial and price-change notice (last 60–400 days; search terms: renewal, renew, contract, subscription, direct debit, payment confirmation, receipt, invoice, price change, trial, "will be charged"). For each one, record in `bills.md`:
   - provider, ref, cost and billing cycle
   - next payment / renew / end date
   - notice period
   - how it's paid
   
   Mark unknowns `?`, and new items `NEW`. List what's due in the next 60 days.
   If `notes.md` names a local bank-data folder, also list recurring debits from it (direct debits, card subscriptions, PayPal). Bank data finds bills Gmail misses (council tax, mortgage, loans, second phone lines).
3. **Verify** dates and prices in the provider account. Emails can be wrong, e.g. an estimated vs actual renewal date.
4. **Research** current deals (web search) for each due item; note sources.
5. **Quote** in the browser for due insurance on MoneySuperMarket and Compare the Market (prices differ: CTM applied a Clubcard price MSM didn't). Direct Line is now listed on MSM; quote an insurer direct only if it is on neither site. Log in so details prefill. Save each to `quotes/`. Broadband/energy/mobile: provider new-customer prices + one comparison site.
6. **Remind**: for every ledger item with a known date, make sure a calendar event exists for its decide-by date (no duplicates: search the calendar first):
   - car/home insurance: renewal − 21 to 26 days (cheapest quote window)
   - contracts and broadband: intro-price end − 30 days (notice period)
   - subscriptions: price rise or renewal − 7 days
   - free trials: end − 2 days
   - cooling-off end − 2 days
   
   Record each event ID in `bills.md`.
7. **Sync**: rewrite the Sheet tabs from the markdown files. The Artifact (a Data dashboard) reads the Ledger and Quotes tabs live, so it needs no republish.
8. **Report**: terminal table with due items, current vs best option, saving and next action, plus the Artifact link.
9. **After the user signs up or cancels** anything: read the confirmation page in the browser pane and/or the confirmation email (Gmail), then record in `bills.md` + Sheet Ledger:
   - provider, product, policy/account number, start date and renewal/end date
   - cost (deposit, monthly amount, annual total), payment method and finance provider
   - cover limits and excesses, cooling-off end, how to cancel/contact (phone, portal URL)
   - for a cancellation: cancellation ref, effective date, refund due and when

   Add the renewal reminder (step 6) and mark the old item cancelled. Save policy document links in the quote/notes file.

Monthly nudge: a recurring calendar event on the 1st at 18:00 reminds the user to run `/bills-review`. Create it on first run if missing.

## Site notes
- Tesco car insurance account: `tescoinsurance.com/sss/auth` (not the Tesco Bank login). The renewal price appears about 3 weeks before renewal.
- MoneySuperMarket:
  - Login is needed before results; the start date can be at most 30 days out.
  - Radios are React components: click the parent `<label>`.
  - Duplicate hidden inputs: use `>> visible=true`.
  - Job and industry are autocomplete lists: pick the closest match and record it.
  - Date picker: click `button[aria-label^="<Weekday>, <D> <Month> <YYYY>"]`.
- Swinton: cancel by live chat (weekday and Saturday office hours) or phone; there's no email route. The portal's "I'd like to cancel" only shows a phone number.
- MyAviva: Akamai blocks the T3 pane login ("Access Denied" at MFA). Use the browser-use CLI, which drives the user's real Chrome; the user logs in there.
- Protection (life, critical illness, income protection): look for existing policies and old adviser quotes in Gmail first. A guaranteed-premium policy bought young is rarely worth replacing; look for gaps instead.
- Car insurance quotes are cheapest 21–26 days before renewal. Home insurance has a 14-day cooling-off period. Loyalty pricing (charging renewers more than new customers) has been banned since 2022, but haggling still works.

## TODO (grow as we go)
- Home insurance flow: needs house details in `profile.md` (build year, type, bedrooms, rebuild cost, contents value, locks/alarm, flood/subsidence).
- Energy tariff comparison for solar + battery + export.
- Monthly budget view from bank data (salaries already in profile).
