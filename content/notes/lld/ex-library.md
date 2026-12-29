## How can a book be both borrowed and available?

A library owns three copies of the same novel. Marking the title as borrowed after one loan hides two available copies.

Give every physical copy its own ID. A loan connects a reader to that copy, while the title holds shared details such as the author.

## The problem in plain words

Design the software for a library: members search the catalogue, borrow physical copies of books, return them, place holds when every copy is out, and pay fines when they're late. Different kinds of members (students, faculty) have different borrowing limits, loan durations and fine rules.

It looks simple, but it tests whether you can:

- separate a **catalogue entry** (the book as a title) from a **physical copy** (one item on a shelf);
- model **lifecycles** (a copy goes available → loaned → returned → reserved → loaned …);
- keep **policies** (limits, durations, fines) out of the core classes;
- handle the **concurrency** of two people borrowing the last copy at the same moment;
- use **events** to notify the next person in a hold queue.

## Requirements (typical)

- Catalogue of books (title, authors, ISBN, subject) with search.
- Multiple physical copies per book, each with a barcode and status.
- Members borrow and return copies; limits per member type.
- Holds/reservations when no copy is available; notify the next member.
- Fines for late returns; policies vary by member type.

Clarify: can members renew? How long is a reserved copy held for the member before it goes to the next person? Are fines blocking (no borrowing with unpaid fines over some amount)? Is there a librarian role with extra actions (add copies, mark lost)?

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

```text
Book "Clean Code" (ISBN 978-0132350884)
 ├── BookItem B-0001  AVAILABLE   rack 3A
 ├── BookItem B-0002  LOANED      (Loan L-77 to member M-12, due 2026-11-20)
 └── BookItem B-0003  RESERVED    (for member M-40, until 2026-11-12)
```

A member places a hold on the **book** ("any copy of Clean Code"), not on a particular copy, and is satisfied by whichever copy comes back first.

```python
from dataclasses import dataclass, field
from datetime import datetime
from enum import Enum, auto

class ItemStatus(Enum):
    AVAILABLE = auto(); LOANED = auto(); RESERVED = auto(); LOST = auto()

class MemberType(Enum):
    STUDENT = auto(); FACULTY = auto()

@dataclass(frozen=True)
class Book:
    isbn: str
    title: str
    authors: tuple[str, ...]
    subject: str

@dataclass
class BookItem:
    barcode: str
    book: Book
    status: ItemStatus = ItemStatus.AVAILABLE
    reserved_for: str | None = None          # member id while RESERVED

@dataclass
class Loan:
    id: str
    item: BookItem
    member_id: str
    issued_at: datetime
    due_at: datetime
    returned_at: datetime | None = None
```

### The copy's lifecycle

```text
            checkout                 return (no holds)
AVAILABLE ───────────▶ LOANED ───────────────────────▶ AVAILABLE
    ▲                    │ return (holds waiting)
    │ hold expires,      ▼
    │ no more holds   RESERVED ──checkout by the reserving member──▶ LOANED
    └────────────────────┘
any state ──mark lost──▶ LOST
```

Every transition goes through a method that checks the current state; illegal moves (returning an AVAILABLE copy, lending a RESERVED copy to the wrong member) raise errors.

## Policies

```python
from datetime import timedelta
from typing import Protocol

class LoanPolicy(Protocol):
    def max_loans(self, member) -> int: ...
    def loan_period(self, member) -> timedelta: ...

class StandardLoanPolicy:
    LIMITS = {MemberType.STUDENT: (5, timedelta(days=14)), MemberType.FACULTY: (20, timedelta(days=60))}
    def max_loans(self, member): return self.LIMITS[member.type][0]
    def loan_period(self, member): return self.LIMITS[member.type][1]
```

Keeping limits and durations in a policy object means a new member type (alumni, visiting scholar) or a rule change ("students get 21 days during exams") never touches `LibraryService`.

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

The service ties it together:

```python
import threading

class LibraryService:
    def __init__(self, loans, holds, loan_policy, fine_policy, clock, events, ids):
        self.loans, self.holds = loans, holds
        self.loan_policy, self.fine_policy = loan_policy, fine_policy
        self.clock, self.events, self.ids = clock, events, ids
        self._lock = threading.Lock()           # one lock is fine for an in-memory exercise

    def checkout(self, member, item):
        with self._lock:
            if self.loans.overdue_count(member.id) > 0:
                raise MemberBlocked("return overdue items first")
            if self.loans.active_count(member.id) >= self.loan_policy.max_loans(member):
                raise LoanLimitReached(member.id)
            if item.status == ItemStatus.RESERVED and item.reserved_for != member.id:
                raise ItemReserved(item.barcode)
            if item.status not in (ItemStatus.AVAILABLE, ItemStatus.RESERVED):
                raise ItemUnavailable(item.barcode)
            now = self.clock.now()
            item.status, item.reserved_for = ItemStatus.LOANED, None
            loan = Loan(self.ids.next(), item, member.id, now, now + self.loan_policy.loan_period(member))
            self.loans.add(loan)
            return loan

    def return_item(self, item):
        with self._lock:
            loan = self.loans.active_for(item.barcode)
            if loan is None:
                raise NotOnLoan(item.barcode)
            loan.returned_at = self.clock.now()
            fine = self.fine_policy.fine(loan, loan.returned_at)
            next_member = self.holds.pop_next(item.book.isbn)
            if next_member:
                item.status, item.reserved_for = ItemStatus.RESERVED, next_member
                self.events.publish("copy_reserved", member_id=next_member, barcode=item.barcode)
            else:
                item.status = ItemStatus.AVAILABLE
            return fine
```

The checks run in a deliberate order (member eligibility, then item state), each raising a specific domain error the UI can explain.

## Holds

A hold queue per ISBN is first-in-first-out (`collections.deque` or a queue table ordered by `created_at`). Edge cases worth handling:

- A member can't hold a book they already have on loan, or hold the same book twice.
- If a copy is available on the shelf, a hold should be refused (just borrow it).
- A reserved copy waits a limited time (e.g. 3 days); a scheduled job expires stale reservations and passes the copy to the next holder, or back to AVAILABLE.
- Notification is an **event**; email/SMS delivery happens in a subscriber, outside the critical section.

## Search

Index by title words, author and subject (in-memory maps for the exercise; a search index in production). Return `Book`s with availability counts.

```python
from collections import defaultdict

class SearchService:
    def __init__(self):
        self.by_word, self.by_author, self.by_subject = defaultdict(set), defaultdict(set), defaultdict(set)
    def index(self, book):
        for w in book.title.lower().split():
            self.by_word[w].add(book.isbn)
        for a in book.authors:
            self.by_author[a.lower()].add(book.isbn)
        self.by_subject[book.subject.lower()].add(book.isbn)
    def search_title(self, query):
        sets = [self.by_word.get(w, set()) for w in query.lower().split()]
        return set.intersection(*sets) if sets else set()
```

## Tests worth writing

- Member at loan limit can't borrow.
- Returning a held title reserves the copy for the first in queue and notifies them.
- Fine: 3 days late at ₹10/day = ₹30; capped policy respects the cap.
- Two members can't check out the same copy concurrently.
- A reserved copy can only be checked out by the member it's reserved for.
- An expired reservation moves to the next holder.

## Discussion points

Expiring holds if not collected, renewals, lost-item handling, and persistence with a unique constraint on active loans per item.

- **Renewals**: allowed only if no one is waiting for the book and the member has renewals left; extend `due_at` from today or from the old due date (a product decision).
- **Lost items**: mark LOST, charge the replacement cost (another policy), close the loan.
- **Persistence**: `loans(item_barcode, member_id, issued_at, due_at, returned_at)` with a unique index on `item_barcode WHERE returned_at IS NULL` makes the database reject a second active loan of the same copy, even across servers.
- **Scaling the design**: a single global lock is fine in memory; with a database, row-level conditional updates (`UPDATE items SET status='LOANED' WHERE barcode=? AND status='AVAILABLE'`) replace it.

## In depth: a library management walkthrough

### Model

- `Book` (ISBN, title, authors) vs `BookCopy` (barcode, status, location): one title, many physical copies.
- `Member` with a `MembershipType` that defines borrow limits and loan periods.
- `Loan(copy, member, borrowed_at, due_at, returned_at)` and `Reservation(book, member, created_at, status)`.
- `FinePolicy` as a strategy (per day, capped, waived for faculty).

### Checkout and return as transactions

```python
class Library:
    def checkout(self, member, copy, now):
        if not member.active:
            raise PermissionError("membership inactive")
        if len(member.loans) >= member.type.max_loans:
            raise ValueError("borrow limit reached")
        if copy.status == "on_hold" and copy.held_for != member.id:
            raise ValueError("copy is held for another member")
        if copy.status not in ("available", "on_hold"):
            raise ValueError("copy not available")
        copy.status, copy.held_for = "loaned", None
        loan = Loan(copy, member, now, now + member.type.loan_days * 86400)
        member.loans.append(loan)
        return loan

    def return_copy(self, loan, now):
        loan.returned_at = now
        loan.member.loans.remove(loan)
        fine = self.fine_policy.fine(loan, now)
        nxt = self.reservations.pop_next(loan.copy.book)   # FIFO per title
        if nxt:
            loan.copy.status, loan.copy.held_for = "on_hold", nxt.member.id
            self.notifier.notify(nxt.member, f"{loan.copy.book.title} is ready")
        else:
            loan.copy.status = "available"
        return fine
```

In a real system each method runs in a database transaction with a row lock on the copy, so two librarians can't lend the same copy.

### Rules worth stating

Renewals refused if someone has reserved the title or the renewal limit is reached; holds expire after N days and pass to the next reservation (a scheduled job); lost books charge a replacement fee and update inventory; fines block borrowing above a threshold.

### Extensions

Search by title, author or ISBN (indexes or a search engine), multiple branches with transfers, e-books with licence counts, and reporting from the loan history (most borrowed titles, overdue rates).

## Common mistakes

- One `Book` class for both titles and copies, so holds and loans get tangled.
- Fine and loan rules hard-coded in `Member` subclasses.
- Notifying users (sending email) while holding the lock.
- Forgetting the reserved-for check, so a reserved copy goes to whoever is at the desk.

## Recap

- Book (title) vs BookItem (copy) is the central decision.
- Copy lifecycle as explicit states and checked transitions.
- Policies for limits, durations and fines; events for hold notifications.
- Atomic checkout, enforced by a lock in memory or a unique constraint in the database.
