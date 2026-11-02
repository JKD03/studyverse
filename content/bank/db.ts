import type { QuizQuestion } from "../types";
import { mc, ms, num, open, ord, txt } from "./helpers";

// Databases & SQL. SQL questions share one small schema with sample rows so expected results can
// be worked out by hand (and verified: see tests/db/sql-bank.test.ts).
export const SQL_SCHEMA = `**Schema and sample data**

\`\`\`sql
departments(id, name)
  (1, 'Eng'), (2, 'Sales'), (3, 'HR')

employees(id, name, dept_id, salary, manager_id)
  (1, 'Asha', 1, 120, NULL)
  (2, 'Ben',  1, 100, 1)
  (3, 'Chen', 2,  90, 1)
  (4, 'Dev',  2,  90, 3)
  (5, 'Eli',  NULL, 70, NULL)
\`\`\``;
// The "Query" line keeps schema and query as two separate, always-visible code blocks.
const ctx = (sql?: string) => ({ context: sql ? `${SQL_SCHEMA}\n\n**Query**\n\n\`\`\`sql\n${sql}\n\`\`\`` : SQL_SCHEMA });

export const dbBank: Record<string, QuizQuestion[]> = {
  "relational-fundamentals": [
    mc("E", "What does a foreign key enforce?", ["Uniqueness of a column", "That a value exists in the referenced table's key (referential integrity)", "Faster queries", "Encryption"], 1,
      "It prevents orphans, e.g. an order pointing to a user that doesn't exist.", {
        notes: ["That's UNIQUE.", "Correct.", "Not inherently; index it yourself.", "No."],
      }),
    num("E", "How many rows does `SELECT * FROM departments CROSS JOIN employees` return?", 15, "A cross join returns every pair: 3 × 5 = 15.", ctx()),
    ms("M", "Which are true of a primary key?", ["Unique", "Not null", "One per table", "Must be an auto-increment integer"], [0, 1, 2],
      "Any unique, non-null column or combination works: natural keys, UUIDs or composites.", {
        notes: ["Correct.", "Correct.", "Correct.", "Not required."],
      }),
    txt("E", "Which constraint stops two users registering the same email?", ["UNIQUE", "unique constraint", "unique index"], "A UNIQUE constraint (backed by a unique index)."),
    ord("M", "Order SQL's logical processing of a SELECT.", ["FROM / JOIN", "WHERE", "GROUP BY", "HAVING", "SELECT", "ORDER BY", "LIMIT"],
      "This is why WHERE can't use SELECT aliases and HAVING filters groups after aggregation."),
    mc("M", "What does ON DELETE CASCADE on orders.user_id do when a user is deleted?", ["Blocks the delete", "Deletes that user's orders too", "Sets user_id to NULL", "Nothing"], 1,
      "CASCADE propagates the delete. RESTRICT blocks it; SET NULL clears the reference.", {
        notes: ["That's RESTRICT/NO ACTION.", "Correct.", "That's SET NULL.", "No."],
      }),
    open("M", "Model students enrolling in courses (many-to-many), with each enrolment's grade and date.", [
      "students(id, …) and courses(id, …) tables",
      "A junction table enrollments(student_id FK, course_id FK, grade, enrolled_at)",
      "Composite primary key or unique(student_id, course_id)",
      "Attributes of the relationship live on the junction table",
      "Indexes for lookups in both directions",
    ], "students(id PK, name), courses(id PK, title), enrollments(student_id REFERENCES students, course_id REFERENCES courses, grade, enrolled_at, PRIMARY KEY (student_id, course_id)). The grade belongs to the relationship, not to either entity, so it lives on enrollments. The primary key indexes student → courses; add an index on (course_id) for course → students."),
  ],

  "schema-normalization": [
    mc("E", "What does First Normal Form require?", ["No foreign keys", "Atomic column values: no lists or repeating groups in a cell", "Every table has 3 columns", "No NULLs"], 1,
      "A column like tags = 'a,b,c' violates 1NF; use a child table.", {
        notes: ["No.", "Correct.", "No.", "Not part of 1NF."],
      }),
    mc("M", "order_items(order_id, product_id, qty, product_name), keyed by (order_id, product_id). Which normal form does product_name break?", ["1NF", "2NF: it depends on only part of the composite key (product_id)", "3NF only", "None"], 1,
      "Partial dependency on part of the key violates 2NF; move product_name to products.", {
        notes: ["Values are atomic.", "Correct.", "It's already a 2NF issue.", "It does break one."],
      }),
    mc("M", "employees(id, dept_id, dept_name): which normal form does dept_name break?", ["1NF", "2NF", "3NF: a transitive dependency id → dept_id → dept_name", "BCNF only"], 2,
      "Non-key attributes must depend only on the key. Move dept_name to departments.", {
        notes: ["No.", "The key is a single column.", "Correct.", "It's caught at 3NF."],
      }),
    ms("M", "Which are legitimate reasons to denormalise?", ["Read-heavy paths where joins are a measured bottleneck", "Precomputed counters (like_count) for fast display", "Analytics star schemas", "Avoiding learning joins"], [0, 1, 2],
      "Denormalise deliberately, with a plan for keeping copies consistent.", {
        notes: ["Correct.", "Correct.", "Correct.", "Not a reason."],
      }),
    txt("M", "What is it called when changing a customer's address requires editing many order rows, and missing one leaves inconsistent data?", ["update anomaly", "update"],
      "An update anomaly. Insert and delete anomalies are its siblings."),
    mc("H", "What does BCNF require beyond 3NF?", ["No NULLs", "Every determinant (left side of a functional dependency) is a candidate key", "Every table has a surrogate key", "No composite keys"], 1,
      "3NF allows some dependencies where a non-key attribute determines part of a key; BCNF doesn't.", {
        notes: ["No.", "Correct.", "No.", "No."],
      }),
    open("M", "Normalise orders(order_id, customer_name, customer_email, customer_city, product, qty, price).", [
      "customers(id, name, email UNIQUE, city)",
      "orders(id, customer_id FK, created_at)",
      "order_items(order_id, product_id, qty, unit_price)",
      "products(id, name, price)",
      "Explains which anomalies are removed",
    ], "Split repeated customer data into customers(id, name, email UNIQUE, city). orders(id, customer_id, created_at) references it. Line items go to order_items(order_id, product_id, qty, unit_price), keeping the price at the time of sale, and products(id, name, current_price) holds catalogue data. Changing an email is now one update (no update anomaly), a customer can exist without orders (no insert anomaly), and deleting an order no longer deletes the customer (no delete anomaly)."),
  ],

  joins: [
    num("E", "How many rows does this query return?", 4, "Eli has dept_id NULL, so an inner join drops him: 5 − 1 = 4.",
      ctx("SELECT e.name, d.name FROM employees e JOIN departments d ON e.dept_id = d.id;")),
    num("M", "How many rows does this LEFT JOIN return?", 5, "Every employee appears; Eli gets NULL for the department name.",
      ctx("SELECT e.name, d.name FROM employees e LEFT JOIN departments d ON e.dept_id = d.id;")),
    num("M", "How many rows does this return?", 5, "Eng matches 2, Sales 2, and HR has no employees but still appears once with NULLs: 2 + 2 + 1 = 5.",
      ctx("SELECT d.name, e.name FROM departments d LEFT JOIN employees e ON e.dept_id = d.id;")),
    mc("M", "Which query finds departments with no employees?", [
      "SELECT d.name FROM departments d JOIN employees e ON e.dept_id = d.id WHERE e.id IS NULL",
      "SELECT d.name FROM departments d LEFT JOIN employees e ON e.dept_id = d.id WHERE e.id IS NULL",
      "SELECT d.name FROM departments d WHERE d.id NOT IN (SELECT dept_id FROM employees)",
      "SELECT d.name FROM departments d LEFT JOIN employees e ON e.dept_id = d.id AND e.id IS NULL",
    ], 1, "An anti-join: keep departments whose LEFT JOIN found nothing. (NOT EXISTS also works.) Result: HR.", {
      ...ctx(),
      notes: ["An inner join never produces e.id NULL here.", "Correct.", "Trap: dept_id contains NULL, so NOT IN returns no rows at all.", "The condition is in ON, so every department is returned."],
    }),
    txt("M", "What does this self-join return for Dev? Give the manager name.", ["Chen"],
      "Dev's manager_id is 3, which is Chen.", ctx("SELECT e.name, m.name AS manager FROM employees e JOIN employees m ON e.manager_id = m.id;")),
    ms("M", "Which return every employee and every department, matched where possible?", ["FULL OUTER JOIN", "LEFT JOIN … UNION … RIGHT JOIN (de-duplicated)", "INNER JOIN", "CROSS JOIN"], [0, 1],
      "FULL OUTER keeps unmatched rows from both sides. MySQL lacks it, so emulate with a union.", {
        notes: ["Correct.", "Correct emulation.", "Drops unmatched rows.", "Pairs everything."],
      }),
    open("M", "Write a query listing every department with its headcount, including departments with zero employees.", [
      "Starts FROM departments and LEFT JOINs employees",
      "COUNT(e.id), not COUNT(*), so empty departments show 0",
      "GROUP BY department",
      "Expected result: Eng 2, Sales 2, HR 0",
    ], "```sql\nSELECT d.name, COUNT(e.id) AS headcount\nFROM departments d\nLEFT JOIN employees e ON e.dept_id = d.id\nGROUP BY d.id, d.name\nORDER BY d.name;\n```\nCOUNT(e.id) skips the NULL produced for HR, giving 0; COUNT(*) would wrongly count HR as 1. Result: Eng 2, HR 0, Sales 2.", ctx()),
  ],

  aggregations: [
    num("E", "What does `SELECT COUNT(dept_id) FROM employees;` return?", 4, "COUNT(column) skips NULLs; Eli's dept_id is NULL. COUNT(*) would return 5.", ctx()),
    num("E", "What is the average salary in department 2?", 90, "Chen 90 and Dev 90: average 90.", ctx("SELECT AVG(salary) FROM employees WHERE dept_id = 2;")),
    num("M", "How many rows does this return?", 2, "Group sums: dept 1 = 220, dept 2 = 180, dept NULL = 70. Two groups pass the HAVING filter.",
      ctx("SELECT dept_id, SUM(salary) FROM employees GROUP BY dept_id HAVING SUM(salary) > 150;")),
    mc("E", "What's the difference between WHERE and HAVING?", ["None", "WHERE filters rows before grouping; HAVING filters groups after aggregation", "HAVING is faster", "WHERE only works with joins"], 1,
      "Put row-level conditions in WHERE so fewer rows are aggregated.", {
        notes: ["They differ.", "Correct.", "Not inherently.", "No."],
      }),
    ms("M", "Which statements are true?", ["NULLs form their own group in GROUP BY", "AVG ignores NULL values", "COUNT(*) counts rows including NULLs", "SUM of an empty set returns 0"], [0, 1, 2],
      "SUM over no rows returns NULL. Wrap it in COALESCE(SUM(x), 0) if you need 0.", {
        notes: ["Correct.", "Correct.", "Correct.", "It returns NULL."],
      }),
    txt("E", "Which function returns its first non-NULL argument, e.g. to show 0 instead of NULL?", ["COALESCE", "coalesce", "IFNULL", "NVL"],
      "COALESCE is standard SQL; IFNULL and NVL are vendor variants."),
    open("M", "Write a query for the second-highest distinct salary. What does it return on this data?", [
      "Handles duplicates (DISTINCT or DENSE_RANK)",
      "Returns NULL (not an error) if there's no second value",
      "Correct result: 100",
    ], "```sql\nSELECT MAX(salary) FROM employees\nWHERE salary < (SELECT MAX(salary) FROM employees);\n```\nor with DENSE_RANK() = 2. The distinct salaries are 120, 100, 90, 70, so the answer is 100. The MAX-based query naturally returns NULL when there's only one distinct salary.", ctx()),
  ],

  "ctes-windows": [
    num("M", "What DENSE_RANK does Eli (salary 70) get?", 4, "Distinct salaries in descending order: 120 (1), 100 (2), 90 (3), 70 (4). DENSE_RANK leaves no gaps.",
      ctx("SELECT name, DENSE_RANK() OVER (ORDER BY salary DESC) FROM employees;")),
    num("M", "With RANK() instead, what rank does Eli get?", 5, "RANK leaves gaps after ties: 120 → 1, 100 → 2, 90 and 90 → 3, 70 → 5.",
      ctx("SELECT name, RANK() OVER (ORDER BY salary DESC) FROM employees;")),
    mc("M", "How do you compute a running total of salary in id order?", ["SUM(salary) GROUP BY id", "SUM(salary) OVER (ORDER BY id)", "COUNT(*) OVER ()", "A self cross join"], 1,
      "A window with ORDER BY uses a frame from the start up to the current row.", {
        notes: ["Groups each row alone.", "Correct.", "Counts all rows.", "Inefficient."],
      }),
    ms("M", "Which are true of window functions?", ["They don't collapse rows like GROUP BY", "PARTITION BY restarts the computation per group", "They can't appear in WHERE directly (wrap them in a subquery or CTE)", "They need GROUP BY"], [0, 1, 2],
      "Windows are evaluated after WHERE, which is why filtering on them needs an outer query.", {
        notes: ["Correct.", "Correct.", "Correct.", "Not required."],
      }),
    txt("M", "Which keyword lets a CTE reference itself, e.g. to walk a manager hierarchy?", ["WITH RECURSIVE", "RECURSIVE", "with recursive"],
      "WITH RECURSIVE: an anchor query UNION ALL a recursive step."),
    mc("H", "What does LAG(salary) OVER (ORDER BY id) return for Ben (id 2)?", ["100", "120 (Asha's salary)", "NULL", "90"], 1,
      "LAG reads the previous row in the window order. For the first row it's NULL.", {
        ...ctx(),
        notes: ["That's Ben's own salary.", "Correct.", "Only for the first row.", "That's LEAD."],
      }),
    open("H", "Write a query returning the top earner in each department, with ties handled explicitly.", [
      "Window function partitioned by dept_id, ordered by salary DESC",
      "Filter in an outer query or CTE (not in WHERE directly)",
      "States whether ties are kept (RANK/DENSE_RANK) or broken (ROW_NUMBER)",
      "Result on the data: Asha (Eng); Chen and Dev tie in Sales if ties are kept",
    ], "```sql\nWITH ranked AS (\n  SELECT name, dept_id, salary,\n         RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS r\n  FROM employees WHERE dept_id IS NOT NULL\n)\nSELECT name, dept_id, salary FROM ranked WHERE r = 1;\n```\nRANK keeps ties: Asha for dept 1, Chen and Dev for dept 2. Use ROW_NUMBER with a tiebreaker (ORDER BY salary DESC, id) to return exactly one per department.", ctx()),
  ],

  indexing: [
    mc("E", "Which index type do relational databases use by default for equality and range queries?", ["Hash", "B-tree", "Bitmap", "Full-text"], 1,
      "B-trees keep keys sorted, supporting =, <, >, BETWEEN and ORDER BY.", {
        notes: ["Equality only (in Postgres).", "Correct.", "Analytics engines.", "Text search."],
      }),
    mc("M", "With an index on (country, city), which query can't use it efficiently?", ["WHERE country = 'IN'", "WHERE country = 'IN' AND city = 'Pune'", "WHERE city = 'Pune'", "WHERE country = 'IN' ORDER BY city"], 2,
      "Composite B-tree indexes serve leftmost prefixes; filtering only on the second column needs its own index.", {
        notes: ["Leftmost prefix.", "Both columns.", "Correct: skips the leading column.", "Prefix plus sort order."],
      }),
    ms("M", "What are the costs of adding an index?", ["Slower inserts, updates and deletes", "Extra storage", "More work for the planner and vacuum", "Slower reads on every query"], [0, 1, 2],
      "Indexes speed up matching reads; writes pay to maintain them.", {
        notes: ["Correct.", "Correct.", "Correct.", "Unrelated queries are unaffected."],
      }),
    txt("M", "What do you call an index containing every column a query needs, so the table isn't touched?", ["covering index", "covering", "index-only scan"],
      "A covering index enables index-only scans (Postgres INCLUDE columns help)."),
    mc("M", "Why can `WHERE lower(email) = 'a@b.com'` ignore a plain index on email?", ["Lower-case is slow", "The index stores email, not lower(email); create an expression index on lower(email)", "Indexes can't hold strings", "It always uses the index"], 1,
      "Functions on indexed columns hide them from the planner unless you index the expression.", {
        notes: ["No.", "Correct.", "They can.", "Not without an expression index."],
      }),
    num("M", "With an index on (country, city, age), how many leading index columns does `WHERE country = 'IN' AND age = 30` use for seeking?", 1,
      "Only country: the missing city column breaks the prefix, so age filters during the scan."),
    open("H", "Choose an index for: `SELECT * FROM orders WHERE user_id = $1 AND status = 'open' ORDER BY created_at DESC LIMIT 20`.", [
      "Composite index with the equality columns first: (user_id, status, created_at DESC)",
      "Sort order matches, so no separate sort step and LIMIT stops early",
      "Considers a partial index WHERE status = 'open' if open orders are a small subset",
      "Verifies with EXPLAIN ANALYZE",
    ], "Create INDEX ON orders (user_id, status, created_at DESC). Equality columns come first, then the ORDER BY column, so the database seeks to (user, 'open') and reads the first 20 entries already sorted: no sort, early stop. If open orders are rare, a partial index (user_id, created_at DESC) WHERE status = 'open' is smaller and faster. Confirm with EXPLAIN ANALYZE that it's an Index Scan with no Sort node."),
  ],

  "query-optimization": [
    mc("E", "What does EXPLAIN ANALYZE show?", ["The table schema", "The chosen plan plus actual row counts and timings from running the query", "Index sizes", "Lock waits only"], 1,
      "Compare estimated and actual rows to spot bad estimates.", {
        notes: ["No.", "Correct.", "No.", "No."],
      }),
    mc("M", "What is the N+1 query problem?", ["Too many indexes", "Loading a list (1 query), then running one query per item (N queries) instead of one batched query", "A join with N tables", "Off-by-one pagination"], 1,
      "Fix with joins, IN batches, or ORM eager loading.", {
        notes: ["No.", "Correct.", "No.", "No."],
      }),
    ms("M", "Which speed up deep pagination (page 5,000)?", ["Keyset pagination: WHERE id > last_seen ORDER BY id LIMIT 50", "An index matching the sort order", "Bigger OFFSET values", "Caching total counts or avoiding exact counts"], [0, 1, 3],
      "OFFSET still reads and discards all the skipped rows.", {
        notes: ["Correct.", "Correct.", "Makes it worse.", "COUNT(*) on large tables is costly."],
      }),
    txt("E", "In a PostgreSQL plan, which node reads every row of a table?", ["Seq Scan", "sequential scan", "seq scan"], "Seq Scan. Fine for small tables or large fractions of rows."),
    mc("M", "The planner estimates 10 rows but 2 million come back, and it picks a nested loop. What's the likely fix?", ["Add RAM", "Refresh statistics (ANALYZE) or improve them (extended stats); then the planner picks a hash join", "Restart the server", "Drop indexes"], 1,
      "Bad estimates lead to bad plans; statistics drive estimates.", {
        notes: ["Doesn't fix estimates.", "Correct.", "No.", "No."],
      }),
    mc("H", "Why can `WHERE created_at::date = '2026-11-01'` be slow on an indexed timestamp?", ["Dates are slow", "The cast hides the column from the index; use a range: created_at >= '2026-11-01' AND created_at < '2026-11-02'", "It's always fast", "Timezones"], 1,
      "Make predicates 'sargable' (searchable by the index) by keeping the column bare.", {
        notes: ["No.", "Correct.", "No.", "Related but not the main point."],
      }),
    open("M", "A dashboard query went from 50 ms to 8 s after data grew. Describe your investigation.", [
      "Reproduce with real parameters; capture EXPLAIN (ANALYZE, BUFFERS)",
      "Find the expensive node: seq scans, bad estimates, sorts spilling to disk, nested loops",
      "Check indexes, statistics freshness and query shape (functions on columns, OR, OFFSET)",
      "Fix one thing, measure again; consider caching or precomputation if inherent",
    ], "Reproduce with production-like data and parameters, then run EXPLAIN (ANALYZE, BUFFERS). Look for the node with the most time or rows: a Seq Scan on a big table, a Sort spilling to disk (work_mem), or estimate-vs-actual gaps. Check that matching indexes exist and are usable (sargable predicates), that statistics are fresh (ANALYZE), and whether pagination uses OFFSET. Apply one change (an index, a rewrite, a statistics update), re-measure, and keep the plan in the PR. If the query is inherently heavy, precompute (materialised view) or cache."),
  ],

  transactions: [
    mc("E", "What does atomicity in ACID mean?", ["Data is encrypted", "All of a transaction's changes happen, or none do", "Queries run in parallel", "Data is replicated"], 1,
      "A failure mid-transaction rolls everything back.", {
        notes: ["No.", "Correct.", "No.", "No."],
      }),
    mc("M", "Which is the lowest isolation level that prevents non-repeatable reads?", ["Read Uncommitted", "Read Committed", "Repeatable Read", "There isn't one"], 2,
      "Repeatable Read gives a stable snapshot for rows already read. Serializable also prevents phantoms and write skew.", {
        notes: ["Allows dirty reads.", "Re-reading can change.", "Correct.", "There is."],
      }),
    ms("M", "Which anomalies can happen under PostgreSQL's Read Committed?", ["Non-repeatable reads", "Phantom reads", "Lost updates with read-modify-write in application code", "Dirty reads"], [0, 1, 2],
      "PostgreSQL never allows dirty reads.", {
        notes: ["Correct.", "Correct.", "Correct, unless you use FOR UPDATE or atomic updates.", "Not in Postgres."],
      }),
    txt("E", "What is PostgreSQL's default isolation level?", ["read committed", "READ COMMITTED"], "Read Committed: each statement sees data committed before it began."),
    ord("M", "Order a safe money transfer of 100 from account A to B.", ["BEGIN", "UPDATE accounts SET balance = balance − 100 WHERE id = A AND balance >= 100 (check one row changed)", "UPDATE accounts SET balance = balance + 100 WHERE id = B", "COMMIT (or ROLLBACK if the debit changed no rows)"],
      "The conditional debit prevents overdrafts atomically; both updates commit together."),
    mc("M", "What does SELECT … FOR UPDATE do?", ["Updates rows", "Locks the selected rows so concurrent transactions can't change them until you commit", "Speeds up selects", "Creates a snapshot"], 1,
      "Use it for read-then-write logic that must not race.", {
        notes: ["No.", "Correct.", "No.", "No."],
      }),
    open("H", "Prevent overselling: 10 units of a product, many concurrent buyers.", [
      "An atomic conditional update: UPDATE inventory SET qty = qty − n WHERE id = ? AND qty >= n",
      "Check the affected row count (0 means sold out)",
      "Or SELECT … FOR UPDATE then update, inside one transaction",
      "Create the order in the same transaction",
      "Mentions a CHECK (qty >= 0) constraint as a safety net",
    ], "In one transaction: `UPDATE inventory SET qty = qty − $n WHERE product_id = $p AND qty >= $n`. If one row changed, insert the order and commit; if zero, the item is sold out, so roll back. The row lock taken by the UPDATE serialises competing buyers, so the stock can't go negative. Add CHECK (qty >= 0) as a backstop. Reading qty and writing it in separate statements without locking would let two buyers both see 1 left."),
  ],

  locking: [
    mc("E", "What does PostgreSQL do when it detects a deadlock?", ["Waits forever", "Aborts one of the transactions with an error so the other can continue", "Restarts the server", "Merges the transactions"], 1,
      "The application should retry the aborted transaction.", {
        notes: ["No.", "Correct.", "No.", "No."],
      }),
    mc("M", "How does optimistic locking with a version column work?", ["Lock rows when reading", "UPDATE … SET version = version + 1 WHERE id = ? AND version = ?; zero rows updated means someone else changed it", "Use a mutex in the app", "Retry forever"], 1,
      "No locks while the user edits; conflicts are detected at write time.", {
        notes: ["That's pessimistic.", "Correct.", "Doesn't work across servers.", "No."],
      }),
    num("M", "A row has version 4. How many rows does `UPDATE docs SET body = '…', version = 5 WHERE id = 1 AND version = 3` update?", 0,
      "The version doesn't match, so nothing is updated. The client must reload and retry."),
    ms("M", "Which reduce deadlocks?", ["Touch rows in a consistent order (e.g. sorted by id)", "Keep transactions short", "Retry on deadlock errors", "Lock tables in random order"], [0, 1, 2],
      "Consistent ordering removes the circular wait.", {
        notes: ["Correct.", "Correct.", "Correct (handles the rest).", "Creates cycles."],
      }),
    txt("M", "Which clause lets workers grab queued jobs without waiting on rows other workers locked?", ["SKIP LOCKED", "FOR UPDATE SKIP LOCKED", "skip locked"],
      "FOR UPDATE SKIP LOCKED: each worker takes different rows."),
    mc("H", "When is pessimistic locking (FOR UPDATE) preferable to optimistic locking?", ["Never", "When conflicts are frequent and retries are expensive, such as hot inventory rows", "When users edit documents for minutes", "When reads dominate"], 1,
      "With high contention, optimistic retries thrash; brief pessimistic locks serialise cleanly.", {
        notes: ["No.", "Correct.", "Long-held locks are bad there.", "Optimistic fits."],
      }),
    open("H", "Implement a job queue on a PostgreSQL table for several workers.", [
      "jobs(id, payload, status, run_at, attempts, locked_by/locked_at)",
      "Claim with SELECT … WHERE status = 'queued' AND run_at <= now() ORDER BY run_at FOR UPDATE SKIP LOCKED LIMIT n, then mark running",
      "Mark done or failed; retries with backoff via run_at",
      "Recovery of jobs stuck running when a worker dies (timeout)",
      "Index on (status, run_at)",
    ], "Table jobs(id, payload jsonb, status, run_at, attempts, locked_at). Workers claim in a transaction: `UPDATE jobs SET status = 'running', locked_at = now() WHERE id IN (SELECT id FROM jobs WHERE status = 'queued' AND run_at <= now() ORDER BY run_at FOR UPDATE SKIP LOCKED LIMIT 10) RETURNING *`. On success set done; on failure increment attempts and set run_at = now() + backoff, or 'dead' after the maximum. A sweeper re-queues 'running' jobs whose locked_at is older than the timeout. Index (status, run_at). Handlers must be idempotent because a job can run twice after a crash."),
  ],

  "db-scaling": [
    mc("E", "What do read replicas help with?", ["Write throughput", "Scaling reads and serving analytics without loading the primary", "Schema changes", "Backups only"], 1,
      "Writes still go to the primary. Watch for replication lag.", {
        notes: ["No.", "Correct.", "No.", "They can feed backups, but scaling reads is the point."],
      }),
    mc("M", "What's the difference between partitioning and sharding?", ["Same thing", "Partitioning splits a table within one database server; sharding spreads data across servers", "Sharding is only for NoSQL", "Partitioning needs several servers"], 1,
      "Partitioning helps maintenance and pruning; sharding scales capacity beyond one machine.", {
        notes: ["They differ.", "Correct.", "No.", "No."],
      }),
    ms("M", "Which are benefits of time-based table partitioning?", ["Dropping old data by dropping a partition (instant)", "Partition pruning for time-range queries", "Smaller indexes per partition", "Automatic cross-server scaling"], [0, 1, 2],
      "It stays on one server.", {
        notes: ["Correct.", "Correct.", "Correct.", "That's sharding."],
      }),
    txt("M", "Name a common PostgreSQL connection pooler.", ["PgBouncer", "pgbouncer", "Pgpool", "pgpool-ii", "Supavisor", "Odyssey"],
      "PgBouncer (or Supavisor/Pgpool). Postgres connections are heavyweight processes."),
    mc("M", "Why can 2,000 direct connections to PostgreSQL hurt?", ["They don't", "Each connection is a process using memory; contention rises, so pool to a few dozen active connections", "Postgres caps connections at 100 forever", "Connections are encrypted"], 1,
      "Throughput often peaks at a small multiple of CPU cores.", {
        notes: ["They do.", "Correct.", "Configurable.", "Irrelevant."],
      }),
    mc("H", "What is the expand–contract pattern for schema changes?", ["Drop and recreate", "Add the new structure, dual-write and backfill, switch reads, then remove the old structure, so each step is backwards-compatible", "Change the schema at night", "Use a NoSQL store"], 1,
      "Keeps old and new code running during rolling deploys.", {
        notes: ["Downtime.", "Correct.", "Still risky.", "No."],
      }),
    open("H", "Safely add a NOT NULL column with a computed value to a 500-million-row table without downtime.", [
      "Add the column as nullable (no default rewrite) first",
      "Deploy code that writes the new column for new rows",
      "Backfill in small batches with throttling",
      "Add a CHECK (col IS NOT NULL) NOT VALID constraint, then VALIDATE it (or SET NOT NULL after validation)",
      "Monitor replication lag and locks throughout",
    ], "1) ALTER TABLE … ADD COLUMN x type NULL (instant). 2) Deploy code that writes x on inserts and updates. 3) Backfill in batches (e.g. 10k rows by id range) with pauses, watching replication lag. 4) ALTER TABLE ADD CONSTRAINT x_not_null CHECK (x IS NOT NULL) NOT VALID, then VALIDATE CONSTRAINT, which scans without blocking writes. In Postgres 12+, SET NOT NULL can then use the validated constraint and skip the full scan. 5) Drop the CHECK. Each step is reversible and keeps the old code working."),
  ],
};
