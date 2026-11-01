import { problemsFor, yt, ytList, type ProblemDef, type TrackDef } from "./types";

const HN = "Hussein Nasser";
const TFQ = "techTFQ";
const GS = "Gate Smashers";

export const dbTrack: TrackDef = {
  id: "db",
  code: "D",
  title: "Databases & SQL",
  summary: "Relational modelling, SQL from joins to window functions, indexing, query plans, transactions and scaling.",
  overview: `Backend SDE-2 interviews probe databases in coding rounds (SQL questions), design rounds (data modelling, indexes,
consistency) and project deep dives ("why was that query slow?"). This track covers all three.

Practice queries on LeetCode's database problems, and run the examples in the notes against a local PostgreSQL if you can —
reading EXPLAIN output yourself is the fastest way to learn indexing.`,
  objectives: [
    "Write correct SQL with joins, aggregation, CTEs and window functions",
    "Design normalised schemas and denormalise deliberately",
    "Read query plans and choose indexes",
    "Explain transactions, isolation levels, locking and scaling",
  ],
  completionCriteria: "Complete all topics (including ≥60% of linked SQL problems where present) and pass each assessment.",
  color: "#f4d7a7",
  icon: "database",
  topics: [
    {
      id: "relational-fundamentals", title: "Relational Fundamentals", hours: 2,
      summary: "Tables, keys, constraints, NULL semantics and how SQL is evaluated.",
      objectives: ["Define primary, foreign and candidate keys", "Use constraints to protect data", "Explain NULL's three-valued logic"],
      quiz: [
        { q: "WHERE col = NULL returns…", options: ["Rows where col is null", "No rows — comparisons with NULL are unknown", "All rows", "An error always"], answer: 1, why: "Use IS NULL.", kind: "concept" },
        { q: "Logical evaluation order of a SELECT is roughly…", options: ["SELECT, FROM, WHERE", "FROM/JOIN, WHERE, GROUP BY, HAVING, SELECT, ORDER BY, LIMIT", "ORDER BY first", "Random"], answer: 1, why: "That's why SELECT aliases can't be used in WHERE.", kind: "concept" },
        { q: "A foreign key guarantees…", options: ["Uniqueness", "Referenced rows exist (referential integrity)", "Faster queries", "Encryption"], answer: 1, why: "It prevents orphaned references.", kind: "concept" },
      ],
      resources: [
        ytList("PLxCzCOWd7aiFAN6I8CuViBuCdJgiOkT2Y", "DBMS (Database Management system) Complete Playlist", GS, "Full DBMS course.", { language: "Hindi", primary: true }),
        ytList("PLDzeHZWIZsTpukecmA2p5rhHM14bl2dHU", "DBMS Placements Series 2022", "Love Babbar (CodeHelp - by Babbar)", "DBMS series for placements.", { language: "Hindi" }),
      ],
    },
    {
      id: "schema-normalization", title: "Schema Design & Normalisation", hours: 3, prereqs: ["relational-fundamentals"],
      summary: "Entities and relationships, 1NF–BCNF, anomalies, and when to denormalise.",
      objectives: ["Model 1:1, 1:N and M:N relationships", "Normalise to 3NF/BCNF", "Denormalise for read performance with a plan to stay consistent"],
      quiz: [
        { q: "An M:N relationship is implemented with…", options: ["A column array", "A junction (association) table", "Two foreign keys in one table", "A view"], answer: 1, why: "E.g., enrollments(student_id, course_id).", kind: "concept" },
        { q: "3NF removes…", options: ["Repeating groups", "Transitive dependencies of non-key attributes", "All redundancy", "Primary keys"], answer: 1, why: "Non-key columns depend only on the key.", kind: "concept" },
        { q: "Storing a post's like count on the posts table is…", options: ["Always wrong", "Deliberate denormalisation that must be kept in sync", "Required by 3NF", "A foreign key"], answer: 1, why: "Faster reads, extra write work.", kind: "scenario" },
      ],
      resources: [
        yt("5GDTIUVlHB8", "Lec-24: Introduction to Normalization | Insertion, Deletion & Updation Anomaly", GS, "Anomalies and normal forms.", { language: "Hindi", primary: true }),
      ],
    },
    {
      id: "joins", title: "Joins", hours: 3, prereqs: ["relational-fundamentals"],
      summary: "Inner, left, right, full and self joins; anti-joins; join pitfalls with duplicates and NULLs.",
      objectives: ["Pick the right join type", "Write anti-joins with NOT EXISTS / LEFT JOIN … IS NULL", "Use self joins for hierarchical comparisons"],
      quiz: [
        { q: "Customers who never ordered is best expressed as…", options: ["INNER JOIN", "LEFT JOIN orders … WHERE orders.id IS NULL (or NOT EXISTS)", "CROSS JOIN", "UNION"], answer: 1, why: "An anti-join keeps rows without matches.", kind: "pattern" },
        { q: "Putting a filter on the right table in WHERE after a LEFT JOIN…", options: ["Has no effect", "Can turn it into an inner join by discarding NULL rows", "Speeds it up", "Is required"], answer: 1, why: "Move such filters into the ON clause.", kind: "concept" },
        { q: "Employees earning more than their managers needs…", options: ["A self join on manager_id", "GROUP BY", "A window function only", "UNION ALL"], answer: 0, why: "Join employees to employees.", kind: "pattern" },
      ],
      resources: [
        yt("0OQJDd3QqQM", "SQL JOINS Tutorial for beginners | Practice SQL Queries using JOINS - Part 1", TFQ, "Joins with practice queries.", { language: "English", primary: true }),
        yt("xUsY2jWQa1w", "SQL JOINS Interview Question | What does different SQL Joins return?", TFQ, "Join result counts — a classic interview question.", { language: "English" }),
      ],
      completion: { notes: true, quizPct: 65, coreSolvedPct: 60 },
    },
    {
      id: "aggregations", title: "Aggregation & Subqueries", hours: 3, prereqs: ["joins"],
      summary: "GROUP BY, HAVING, conditional aggregation, correlated subqueries and the 'nth highest' family.",
      objectives: ["Aggregate with GROUP BY/HAVING", "Use CASE inside aggregates", "Write correlated and scalar subqueries"],
      quiz: [
        { q: "HAVING filters…", options: ["Rows before grouping", "Groups after aggregation", "Columns", "Indexes"], answer: 1, why: "WHERE filters rows; HAVING filters groups.", kind: "concept" },
        { q: "COUNT(col) vs COUNT(*)…", options: ["Identical", "COUNT(col) ignores NULLs", "COUNT(*) ignores NULLs", "COUNT(col) counts distinct"], answer: 1, why: "COUNT(*) counts rows.", kind: "concept" },
        { q: "Second highest distinct salary, or NULL if none, can be written as…", options: ["SELECT salary LIMIT 2", "SELECT MAX(salary) FROM e WHERE salary < (SELECT MAX(salary) FROM e)", "ORDER BY salary", "COUNT(salary) = 2"], answer: 1, why: "An aggregate over an empty set returns NULL.", kind: "pattern" },
      ],
      resources: [
        ytList("PLavw5C92dz9FD9XspliRM_HZM_jK7tkii", "SQL Tutorial - Intermediate concepts", TFQ, "Aggregation and subqueries.", { language: "English", primary: true }),
      ],
      completion: { notes: true, quizPct: 65, coreSolvedPct: 60 },
    },
    {
      id: "ctes-windows", title: "CTEs & Window Functions", hours: 4, prereqs: ["aggregations"],
      summary: "WITH clauses, recursive CTEs, ROW_NUMBER/RANK/DENSE_RANK, LAG/LEAD, running totals and gaps-and-islands.",
      objectives: ["Structure queries with CTEs", "Rank within partitions", "Solve consecutive/streak problems with window functions"],
      quiz: [
        { q: "Top 3 salaries per department (ties included) uses…", options: ["ROW_NUMBER", "DENSE_RANK() OVER (PARTITION BY dept ORDER BY salary DESC) ≤ 3", "GROUP BY only", "LIMIT 3"], answer: 1, why: "DENSE_RANK keeps ties without gaps.", kind: "pattern" },
        { q: "Unlike GROUP BY, window functions…", options: ["Collapse rows", "Keep every row while computing over a window", "Can't sort", "Need joins"], answer: 1, why: "They add columns per row.", kind: "concept" },
        { q: "LAG(x) returns…", options: ["The next row's x", "The previous row's x in the window order", "The max x", "A running total"], answer: 1, why: "LEAD looks forward.", kind: "concept" },
      ],
      resources: [
        yt("Ww71knvhQ-s", "SQL Window Function | How to write SQL Query using RANK, DENSE RANK, LEAD/LAG | SQL Queries Tutorial", TFQ, "Window functions in depth.", { language: "English", primary: true }),
        yt("QNfnuK-1YYY", "SQL WITH Clause | How to write SQL Queries using WITH Clause | SQL CTE (Common Table Expression)", TFQ, "CTEs explained.", { language: "English" }),
        yt("zAmJPdZu8Rg", "SQL Window Function | How to write SQL Query using Frame Clause, CUME_DIST | SQL Queries Tutorial", TFQ, "Frames and running totals.", { language: "English" }),
      ],
      completion: { notes: true, quizPct: 65, coreSolvedPct: 60 },
    },
    {
      id: "indexing", title: "Indexing & Query Plans", hours: 4, prereqs: ["joins"],
      summary: "B-tree and hash indexes, composite index order, covering indexes, selectivity and EXPLAIN.",
      objectives: ["Explain how a B-tree index speeds lookups", "Order composite index columns correctly", "Read EXPLAIN / EXPLAIN ANALYZE output"],
      quiz: [
        { q: "With an index on (a, b), which query can use it efficiently?", options: ["WHERE b = 1", "WHERE a = 1 AND b > 5", "WHERE b > 5 ORDER BY a", "WHERE lower(a) = 'x' (no expression index)"], answer: 1, why: "Leftmost-prefix rule: equality on a, then range on b.", kind: "concept" },
        { q: "A covering index…", options: ["Covers all tables", "Contains every column the query needs, avoiding table lookups", "Is a full table scan", "Is unique"], answer: 1, why: "Index-only scans skip the heap.", kind: "concept" },
        { q: "Indexes slow down…", options: ["Reads", "Writes (each insert/update maintains the index)", "Nothing", "Backups only"], answer: 1, why: "Index only what queries need.", kind: "concept" },
      ],
      resources: [
        yt("Jemuod4wKWo", "what is a database index?", HN, "Index fundamentals.", { language: "English", primary: true }),
        yt("P7EUFtjeAmI", "Postgres Explain Explained - How Databases Prepare Optimal Query Plans to Execute SQL", HN, "Reading EXPLAIN output.", { language: "English" }),
      ],
    },
    {
      id: "query-optimization", title: "Query Optimisation", hours: 3, prereqs: ["indexing", "ctes-windows"],
      summary: "Finding slow queries, sargable predicates, N+1, pagination, statistics and rewriting queries.",
      objectives: ["Find slow queries from logs/metrics", "Make predicates index-friendly", "Fix N+1 and deep-offset pagination"],
      quiz: [
        { q: "WHERE YEAR(created_at) = 2026 is slow because…", options: ["YEAR is deprecated", "Wrapping the column in a function prevents a normal index seek", "Dates are large", "It returns too many rows"], answer: 1, why: "Rewrite as a range: created_at >= '2026-01-01' AND < '2027-01-01'.", kind: "concept" },
        { q: "The N+1 problem is…", options: ["A join type", "One query for a list plus one query per item", "An index", "A lock"], answer: 1, why: "Batch with IN or a join.", kind: "concept" },
        { q: "Stale planner statistics can cause…", options: ["Syntax errors", "Bad plan choices (e.g., wrong join order)", "Data loss", "Deadlocks"], answer: 1, why: "Run ANALYZE / keep autovacuum healthy.", kind: "scenario" },
      ],
      resources: [
        yt("wj7KEMEkMUE", "Best Practices Working with Billion-row Tables in Databases", HN, "Strategies for very large tables.", { language: "English", primary: true }),
      ],
    },
    {
      id: "transactions", title: "ACID & Transaction Isolation", hours: 3, prereqs: ["relational-fundamentals"],
      summary: "Atomicity, consistency, isolation, durability; anomalies and isolation levels; MVCC.",
      objectives: ["Explain ACID with examples", "Map anomalies to isolation levels", "Describe how MVCC provides snapshots"],
      quiz: [
        { q: "A non-repeatable read is when…", options: ["You can't read a row", "Re-reading a row in one transaction returns a different committed value", "Rows appear in a range", "A write is lost"], answer: 1, why: "Prevented by Repeatable Read and above.", kind: "concept" },
        { q: "Which level prevents all anomalies (behaves as if serial)?", options: ["Read Uncommitted", "Read Committed", "Repeatable Read", "Serializable"], answer: 3, why: "Serializable may abort transactions to guarantee it.", kind: "concept" },
        { q: "Durability is usually achieved with…", options: ["Caching", "A write-ahead log flushed before commit", "Indexes", "Replication only"], answer: 1, why: "The WAL lets the DB recover committed changes after a crash.", kind: "concept" },
      ],
      resources: [
        yt("pomxJOFVcQs", "Relational Database ACID Transactions (Explained by Example)", HN, "ACID by example.", { language: "English", primary: true }),
        yt("KoULlXKK1H8", "Serializable vs Repeatable Read Isolation Level - When to use one over the other in Database Systems", HN, "Choosing isolation levels.", { language: "English" }),
      ],
    },
    {
      id: "locking", title: "Locks & Deadlocks", hours: 2, prereqs: ["transactions"],
      summary: "Row and table locks, SELECT … FOR UPDATE, optimistic vs. pessimistic concurrency, deadlock handling.",
      objectives: ["Choose optimistic vs. pessimistic locking", "Prevent lost updates", "Diagnose and avoid deadlocks"],
      quiz: [
        { q: "Optimistic concurrency typically uses…", options: ["Table locks", "A version column checked on UPDATE", "Serializable always", "Triggers"], answer: 1, why: "UPDATE … WHERE id = ? AND version = ?; retry if 0 rows.", kind: "concept" },
        { q: "Two transactions lock rows A then B, and B then A. Result?", options: ["Faster commits", "A possible deadlock; the DB aborts one", "Nothing", "Data corruption"], answer: 1, why: "Lock in a consistent order.", kind: "scenario" },
        { q: "SELECT … FOR UPDATE…", options: ["Reads without locks", "Locks selected rows until the transaction ends", "Updates rows", "Creates an index"], answer: 1, why: "Pessimistic lock for read-modify-write.", kind: "concept" },
      ],
      resources: [
        yt("nuBi2XbHH18", "Row-Level Database Locks Explained - (Read vs Exclusive)", HN, "Shared vs. exclusive row locks.", { language: "English", primary: true }),
      ],
    },
    {
      id: "db-scaling", title: "Replication & Database Scaling", hours: 3, prereqs: ["query-optimization", "transactions"],
      summary: "Read replicas, connection pooling, partitioning, sharding and choosing when to scale.",
      objectives: ["Order scaling steps from cheapest to most complex", "Handle replica lag in application code", "Partition large tables"],
      quiz: [
        { q: "Which is usually the cheapest first step for a slow read-heavy DB?", options: ["Sharding", "Adding indexes / caching hot queries", "Multi-region writes", "Rewriting in NoSQL"], answer: 1, why: "Fix queries before adding infrastructure.", kind: "scenario" },
        { q: "Connection poolers (e.g., PgBouncer) help because…", options: ["They cache query results", "Database connections are expensive; pooling bounds and reuses them", "They encrypt traffic", "They shard data"], answer: 1, why: "Thousands of app connections can overwhelm the DB.", kind: "concept" },
        { q: "Table partitioning by month helps…", options: ["All queries equally", "Queries filtered by date and dropping old data cheaply", "Only inserts", "Joins across months"], answer: 1, why: "Partition pruning skips irrelevant partitions.", kind: "concept" },
      ],
      resources: [
        yt("_1IKwnbscQU", "7 Must-know Strategies to Scale Your Database", "ByteByteGo", "Scaling strategies overview.", { language: "English", primary: true }),
        yt("aE2UPg3Ckck", "All Types of Database Replication Discussed", HN, "Replication types.", { language: "English" }),
      ],
    },
  ],
};

export const dbTrackResources = [
  ytList("PLQnljOFTspQXjD0HOzN7P2tgzu7scWpl2", "Database Engineering", HN, "Deep database engineering topics.", { language: "English", primary: true }),
  ytList("PLavw5C92dz9GbmgiW4TWVnxhjMFOIf0Q7", "SQL Tutorial - Advance concepts", TFQ, "Advanced SQL.", { language: "English" }),
  ytList("PLavw5C92dz9Fahr7taauUx5RnTfuGyL--", "Practice Solving COMPLEX SQL Queries", TFQ, "Complex SQL practice.", { language: "English" }),
];

export const dbProblems: ProblemDef[] = [
  ...problemsFor("joins", [
    ["combine-two-tables", "Combine Two Tables", "E", "left join", 10, "foundation", "Every person must appear — LEFT JOIN addresses."],
    ["customers-who-never-order", "Customers Who Never Order", "E", "anti-join", 10, "foundation", "LEFT JOIN orders and keep rows where the order id IS NULL."],
    ["employees-earning-more-than-their-managers", "Employees Earning More Than Their Managers", "E", "self join", 10, "core", "Join Employee e to Employee m on e.managerId = m.id."],
    ["rising-temperature", "Rising Temperature", "E", "self join on dates", 15, "core", "Join each day to the previous calendar day, not the previous row."],
    ["trips-and-users", "Trips and Users", "H", "joins + conditional aggregation", 30, "advanced", "Filter banned clients and drivers, then AVG(status <> 'completed') per day."],
  ]),
  ...problemsFor("aggregations", [
    ["duplicate-emails", "Duplicate Emails", "E", "GROUP BY + HAVING", 10, "foundation", "GROUP BY email HAVING COUNT(*) > 1."],
    ["classes-more-than-5-students", "Classes More Than 5 Students", "E", "GROUP BY + HAVING", 10, "foundation", "Count students per class."],
    ["managers-with-at-least-5-direct-reports", "Managers with at Least 5 Direct Reports", "M", "group then join", 15, "core", "Group by managerId, keep ≥ 5, join back for names."],
    ["second-highest-salary", "Second Highest Salary", "M", "scalar subquery", 15, "core", "MAX of salaries below the MAX returns NULL when absent."],
    ["nth-highest-salary", "Nth Highest Salary", "M", "DENSE_RANK or OFFSET", 20, "core", "Distinct salaries ordered desc, offset N−1."],
    ["department-highest-salary", "Department Highest Salary", "M", "group max + join", 20, "core", "Join each employee to their department's max salary."],
  ]),
  ...problemsFor("ctes-windows", [
    ["rank-scores", "Rank Scores", "M", "DENSE_RANK", 10, "foundation", "DENSE_RANK() OVER (ORDER BY score DESC)."],
    ["consecutive-numbers", "Consecutive Numbers", "M", "LAG/LEAD", 20, "core", "Compare num with LAG(num,1) and LAG(num,2) ordered by id."],
    ["exchange-seats", "Exchange Seats", "M", "CASE on id parity", 15, "core", "Odd ids move to id+1 unless last; even ids move to id−1."],
    ["game-play-analysis-iv", "Game Play Analysis IV", "M", "first event + next day", 20, "core", "Find each player's first login, check a login on the next day."],
    ["department-top-three-salaries", "Department Top Three Salaries", "H", "DENSE_RANK per partition", 25, "revision", "DENSE_RANK() OVER (PARTITION BY departmentId ORDER BY salary DESC) ≤ 3."],
    ["human-traffic-of-stadium", "Human Traffic of Stadium", "H", "gaps and islands", 30, "advanced", "id − ROW_NUMBER() is constant within a consecutive run."],
  ]),
  ...problemsFor("schema-normalization", [
    ["delete-duplicate-emails", "Delete Duplicate Emails", "E", "DELETE with self join", 10, "core", "Delete rows with the same email and a larger id."],
  ]),
];
