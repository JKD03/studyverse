## Requirements (typical)

- Catalogue of books (title, authors, ISBN, subject) with search.
- Multiple physical copies per book, each with a barcode and status.
- Members borrow and return copies; limits per member type.
- Holds/reservations when no copy is available; notify the next member.
- Fines for late returns; policies vary by member type.

## Core model

```text
Book(isbn, title, authors, subject)          ← catalogue entry
BookItem(barcode, book, status, rack)        ← physical copy: AVAILABLE | LOANED | RESERVED | LOST
Member(id, type: STUDENT | FACULTY, activeLoans)
Loan(id, item, member, issuedAt, dueAt, returnedAt)
Hold(book, member, createdAt)                ← FIFO queue per Book
«interface» FinePolicy → PerDayFine, CappedFine
«interface» LoanPolicy → limits & durations per member type
LibraryService, SearchService, HoldQueue (publishes "copy available" events)
```

**Book vs. BookItem** is the key modelling decision: search and holds work on titles; loans work on copies.

## Flows

**Checkout**:
1. Validate member (no overdue items, below loan limit via `LoanPolicy`).
2. If the item is reserved for someone else → reject.
3. Atomically flip `BookItem.status` AVAILABLE → LOANED; create `Loan` with `dueAt` from policy.

**Return**:
1. Close the loan; compute fine with `FinePolicy.fine(loan, returnedAt)`.
2. If the book has holds → mark the copy RESERVED for the first holder and publish an event (Observer) to notify them; otherwise AVAILABLE.

```python
class PerDayFine:
    def __init__(self, cents_per_day, cap_cents=None):
        self.rate, self.cap = cents_per_day, cap_cents

    def fine(self, loan, returned_at):
        days_late = max(0, (returned_at.date() - loan.due_at.date()).days)
        amount = days_late * self.rate
        return min(amount, self.cap) if self.cap is not None else amount
```

## Search

Index by title words, author and subject (in-memory maps for the exercise; a search index in production). Return `Book`s with availability counts.

## Tests worth writing

- Member at loan limit can't borrow.
- Returning a held title reserves the copy for the first in queue and notifies them.
- Fine: 3 days late at ₹10/day = ₹30; capped policy respects the cap.
- Two members can't check out the same copy concurrently.

## Discussion points

Expiring holds if not collected, renewals, lost-item handling, and persistence with a unique constraint on active loans per item.
