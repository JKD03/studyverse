## Who owes whom after dinner?

A pays 60 for three people including A. Splitting the bill makes each share 20. A should receive 40, while B and C each owe 20.

Record payments and shares separately, then subtract each person’s share from what they paid. The balances must add to zero even after another bill.

## The problem in plain words

Design an app like Splitwise: friends share costs (a dinner, rent, a trip), one person pays, and the app tracks who owes whom. Expenses can be split equally, by exact amounts, or by percentages, and the app can suggest the fewest payments needed to settle everything.

What the interviewer is looking for:

- A clean **Strategy** for split types, each with its own validation.
- Correct handling of **money** (no floating point; rounding that never loses or invents a cent).
- A clear model of **balances** and how they're updated.
- An algorithm for **simplifying debts**.

## Requirements (typical)

- Users and groups.
- Add an expense paid by one user, split among participants: **equal**, **exact amounts**, or **percentages**.
- Show each user's balances (who owes whom) overall and per group.
- Settle up; optionally simplify debts to the minimum number of transfers.

Clarify: can several people pay for one expense? (Usually "one payer" to start, extended later.) One currency or several? Can expenses be edited or deleted? (That decides whether balances are stored or recomputed.)

## Core model

```text
User(id, name)
Group(id, members)
Expense(id, paidBy, amountMinor, splits: List<Split>, createdAt)
«interface» SplitStrategy → EqualSplit, ExactSplit, PercentSplit
BalanceSheet: Map<(debtor, creditor), amountMinor>
ExpenseService, SettlementService
```

**Money**: store integer minor units (paise/cents) or a decimal type. Never floats.

Why never floats: `0.1 + 0.2 == 0.30000000000000004` in binary floating point. Splitting and summing many small amounts drifts, balances stop adding up to zero, and someone ends up owing a fraction of a cent forever. Integer cents (or `BigDecimal` / Python `Decimal`) are exact.

```python
from dataclasses import dataclass

@dataclass(frozen=True)
class Split:
    user_id: str
    amount: int            # minor units owed by this user for this expense

@dataclass(frozen=True)
class Expense:
    id: str
    group_id: str | None
    paid_by: str
    amount: int            # minor units
    splits: tuple[Split, ...]
    description: str
```

The `Expense` stores the **resulting splits**, not just the split type. That records exactly what each person owed at the time, even if rules change later, and makes the expense self-describing for history and audits.

## Split strategies with validation

```python
class EqualSplit:
    def shares(self, amount, participants):
        base, rem = divmod(amount, len(participants))
        # distribute the remainder deterministically so shares sum to amount
        return {u: base + (1 if i < rem else 0) for i, u in enumerate(participants)}

class ExactSplit:
    def __init__(self, amounts): self.amounts = amounts
    def shares(self, amount, participants):
        if sum(self.amounts.values()) != amount:
            raise InvalidSplitError("exact amounts must sum to the total")
        return self.amounts

class PercentSplit:
    def __init__(self, pct): self.pct = pct
    def shares(self, amount, participants):
        if sum(self.pct.values()) != 100:
            raise InvalidSplitError("percentages must sum to 100")
        raw = {u: amount * p // 100 for u, p in self.pct.items()}
        leftover = amount - sum(raw.values())
        first = next(iter(raw))
        raw[first] += leftover            # assign rounding remainder explicitly
        return raw
```

```java
interface SplitStrategy {
    Map<String, Long> shares(long amount, List<String> participants);
}

final class EqualSplit implements SplitStrategy {
    public Map<String, Long> shares(long amount, List<String> users) {
        long base = amount / users.size(), rem = amount % users.size();
        Map<String, Long> out = new LinkedHashMap<>();
        for (int i = 0; i < users.size(); i++) out.put(users.get(i), base + (i < rem ? 1 : 0));
        return out;
    }
}

final class PercentSplit implements SplitStrategy {
    private final Map<String, Integer> pct;
    PercentSplit(Map<String, Integer> pct) {
        if (pct.values().stream().mapToInt(Integer::intValue).sum() != 100)
            throw new InvalidSplitException("percentages must sum to 100");
        this.pct = Map.copyOf(pct);
    }
    public Map<String, Long> shares(long amount, List<String> users) {
        Map<String, Long> out = new LinkedHashMap<>();
        long assigned = 0;
        for (String u : users) { long s = amount * pct.get(u) / 100; out.put(u, s); assigned += s; }
        String first = users.get(0);
        out.put(first, out.get(first) + (amount - assigned));   // leftover cents, deterministically
        return out;
    }
}
```

The invariant every strategy must guarantee: **shares sum exactly to the expense amount**. A unit test per strategy pins it down.

Equal split of 100 among three people: 34, 33, 33. Which person gets the extra cent should be deterministic (first in the list, or the payer) so results are reproducible.

## The expense service

```python
class ExpenseService:
    def __init__(self, ledger, ids):
        self.ledger, self.ids = ledger, ids

    def add_expense(self, paid_by, amount, participants, strategy, group_id=None, description=""):
        if amount <= 0:
            raise InvalidExpenseError("amount must be positive")
        if not participants:
            raise InvalidExpenseError("at least one participant")
        shares = strategy.shares(amount, participants)
        if sum(shares.values()) != amount:
            raise InvalidSplitError("shares must sum to the amount")       # defence in depth
        expense = Expense(self.ids.next(), group_id, paid_by, amount,
                          tuple(Split(u, s) for u, s in shares.items()), description)
        self.ledger.record(expense)
        return expense
```

## Balances

When `payer` pays and `u` owes `share`, increase `owes[u][payer]` by `share` and net it against `owes[payer][u]`. Keep only the net direction per pair.

```python
from collections import defaultdict

class BalanceSheet:
    def __init__(self):
        self.net = defaultdict(int)       # (a, b) with a < b → amount b owes a (negative: a owes b)

    def add_debt(self, debtor, creditor, amount):
        if debtor == creditor or amount == 0:
            return
        a, b = sorted((debtor, creditor))
        sign = 1 if creditor == a else -1     # positive means b owes a
        self.net[(a, b)] += sign * amount

    def apply(self, expense):
        for s in expense.splits:
            self.add_debt(s.user_id, expense.paid_by, s.amount)

    def owed_by(self, user):
        out = {}
        for (a, b), amt in self.net.items():
            if user == b and amt > 0: out[a] = amt          # user owes a
            if user == a and amt < 0: out[b] = -amt         # user owes b
        return out
```

Storing one signed number per *unordered* pair means A owing B 30 and B owing A 10 is automatically recorded as "A owes B 20".

**Stored balances vs recomputed**: keeping an append-only list of expenses and settlements (a ledger) and deriving balances from it makes edits, deletes and audits easy: deleting an expense is just recording a reversing entry. Cached balances are an optimisation on top, rebuilt from the ledger if they're ever in doubt.

## Simplifying debts

1. Compute each user's **net** balance (credits − debits).
2. Repeatedly match the largest creditor with the largest debtor; transfer `min(credit, debt)`.

This greedy produces at most n − 1 transfers (finding the true minimum is NP-hard in general, so greedy is the accepted interview answer).

```python
import heapq

def simplify(net):                        # net[user] > 0: is owed money; < 0: owes money
    creditors = [(-amt, u) for u, amt in net.items() if amt > 0]
    debtors = [(amt, u) for u, amt in net.items() if amt < 0]
    heapq.heapify(creditors); heapq.heapify(debtors)
    transfers = []
    while creditors and debtors:
        c_amt, c = heapq.heappop(creditors)      # largest credit (negated)
        d_amt, d = heapq.heappop(debtors)        # largest debt (most negative)
        pay = min(-c_amt, -d_amt)
        transfers.append((d, c, pay))
        if -c_amt > pay: heapq.heappush(creditors, (c_amt + pay, c))
        if -d_amt > pay: heapq.heappush(debtors, (d_amt + pay, d))
    return transfers
```

A worked example:

```text
A paid 90 for A, B, C (30 each); B paid 60 for B and C (30 each)
pairwise debts: B→A 30, C→A 30, C→B 30
net balances:
  A: is owed 30 + 30            → +60
  B: is owed 30, owes 30        →   0
  C: owes 30 + 30               → −60
simplified: C pays A 60   (one transfer instead of three)
```

Each step settles at least one person completely, which is why there are at most n − 1 transfers.

## Settling up

A settlement ("B paid A 20") is recorded like an expense in reverse: it reduces what B owes A. Store it in the same ledger with its own type, so history shows both expenses and payments.

## Tests worth writing

- 100 split equally among 3 → 34, 33, 33 (sums to 100).
- Percentages not summing to 100 → error.
- After settling, all balances are zero.
- Simplification reduces A→B 10, B→C 10 to A→C 10.
- The sum of all users' net balances is always zero (a great invariant check after every operation).

## Discussion points

Rounding policy, currency conversion, concurrency when two expenses update the same balance, audit history (append-only ledger) vs. mutable balances.

- **Multiple payers**: an expense records `payments` (who paid how much) and `splits` (who owes how much); both sum to the total.
- **Currencies**: store the original currency on each expense; convert at a recorded rate when showing a combined balance, never mutate history.
- **Concurrency**: two expenses added at once both update the same pair's balance; use a lock per group, a database transaction, or derive balances from the ledger instead of mutating them.

## In depth: an expense-sharing app walkthrough

### Model

`User`, `Group`, `Expense(payer, amount, splits, currency, created_at)`, `Split(user, amount)`, `Settlement(from, to, amount)`. Store money as **integer minor units** (cents) or decimals, never floats.

### Splits as strategies

```python
class EqualSplit:
    def split(self, amount, users):
        base, rem = divmod(amount, len(users))
        # deterministic remainder: the first `rem` users pay one extra cent
        return {u: base + (1 if i < rem else 0) for i, u in enumerate(users)}

class PercentSplit:
    def __init__(self, percents):
        if sum(percents.values()) != 100:
            raise ValueError("percentages must sum to 100")
        self.percents = percents

    def split(self, amount, users):
        shares = {u: amount * self.percents[u] // 100 for u in users}
        leftover = amount - sum(shares.values())
        for u in users[:leftover]:
            shares[u] += 1
        return shares
```

Every strategy must return shares that sum exactly to the total; test the remainders.

### Balances

Keep a net balance per user (or per pair) updated in the same transaction as each expense, and keep the immutable expense log as the source of truth so balances can be recomputed and audited. Editing an expense applies the reverse of the old splits and the new splits atomically.

### Simplifying debts

Compute each user's net balance, then repeatedly match the largest creditor with the largest debtor (two heaps), transferring the smaller of the two amounts. This produces at most n − 1 transfers. The true minimum number of transfers is NP-hard in general (it's a subset-partition problem: Optimal Account Balancing on LeetCode uses backtracking for small n), so the greedy result is a good practical answer.

### Other details

Multiple currencies (store currency per expense and the rate used at settlement), groups vs one-to-one expenses, notifications when you're added to an expense (observer/events), and concurrency (two members adding expenses at once must not lose balance updates).

## Common mistakes

- Floats for money.
- Rounding each share independently and losing or creating a cent.
- Storing only the split type on the expense, so history changes when rules change.
- Hard-coding split types in `if/else` instead of strategies.
- Forgetting validation (negative amounts, unknown users, a participant list that doesn't match the exact amounts).

## Recap

- Integer minor units; shares must sum exactly to the amount.
- Split types as strategies with their own validation.
- Net balances per pair; derive from an append-only ledger.
- Greedy largest-creditor/largest-debtor matching simplifies debts in ≤ n − 1 transfers.
