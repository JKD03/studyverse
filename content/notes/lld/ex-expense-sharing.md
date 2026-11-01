## Requirements (typical)

- Users and groups.
- Add an expense paid by one user, split among participants: **equal**, **exact amounts**, or **percentages**.
- Show each user's balances (who owes whom) overall and per group.
- Settle up; optionally simplify debts to the minimum number of transfers.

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

## Balances

When `payer` pays and `u` owes `share`, increase `owes[u][payer]` by `share` and net it against `owes[payer][u]`. Keep only the net direction per pair.

## Simplifying debts

1. Compute each user's **net** balance (credits − debits).
2. Repeatedly match the largest creditor with the largest debtor; transfer `min(credit, debt)`.

This greedy produces at most n − 1 transfers (finding the true minimum is NP-hard in general, so greedy is the accepted interview answer).

## Tests worth writing

- 100 split equally among 3 → 34, 33, 33 (sums to 100).
- Percentages not summing to 100 → error.
- After settling, all balances are zero.
- Simplification reduces A→B 10, B→C 10 to A→C 10.

## Discussion points

Rounding policy, currency conversion, concurrency when two expenses update the same balance, audit history (append-only ledger) vs. mutable balances.
