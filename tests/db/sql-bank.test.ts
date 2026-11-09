import { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";

// Executes the SQL questions in content/bank/db.ts against their sample data in an isolated,
// in-memory database, so every stated answer is checked by a real engine, not by hand.
describe("SQL question bank answers", () => {
  let db: PGlite;
  const one = async <T = Record<string, unknown>>(sql: string) => (await db.query<T>(sql)).rows;

  beforeAll(async () => {
    db = new PGlite();
    await db.exec(`
      create table departments (id int primary key, name text);
      create table employees (id int primary key, name text, dept_id int references departments, salary int, manager_id int);
      insert into departments values (1, 'Eng'), (2, 'Sales'), (3, 'HR');
      insert into employees values (1, 'Asha', 1, 120, null), (2, 'Ben', 1, 100, 1), (3, 'Chen', 2, 90, 1), (4, 'Dev', 2, 90, 3), (5, 'Eli', null, 70, null);
    `);
  });

  it("joins", async () => {
    expect(await one(`select * from departments cross join employees`)).toHaveLength(15);
    expect(await one(`select e.name, d.name from employees e join departments d on e.dept_id = d.id`)).toHaveLength(4);
    expect(await one(`select e.name, d.name from employees e left join departments d on e.dept_id = d.id`)).toHaveLength(5);
    expect(await one(`select d.name, e.name from departments d left join employees e on e.dept_id = d.id`)).toHaveLength(5);
    expect(await one(`select d.name from departments d left join employees e on e.dept_id = d.id where e.id is null`)).toEqual([{ name: "HR" }]);
    // The NOT IN trap: a NULL in the subquery makes it return nothing.
    expect(await one(`select d.name from departments d where d.id not in (select dept_id from employees)`)).toHaveLength(0);
    expect(await one(`select d.name from departments d join employees e on e.dept_id = d.id where e.id is null`)).toHaveLength(0);
    expect(await one(`select e.name, m.name as manager from employees e join employees m on e.manager_id = m.id where e.name = 'Dev'`)).toEqual([{ name: "Dev", manager: "Chen" }]);
    expect(await one(`select d.name, count(e.id)::int as headcount from departments d left join employees e on e.dept_id = d.id group by d.id, d.name order by d.name`))
      .toEqual([{ name: "Eng", headcount: 2 }, { name: "HR", headcount: 0 }, { name: "Sales", headcount: 2 }]);
  });

  it("aggregations", async () => {
    expect(await one(`select count(dept_id)::int c from employees`)).toEqual([{ c: 4 }]);
    expect(await one(`select avg(salary)::int a from employees where dept_id = 2`)).toEqual([{ a: 90 }]);
    expect(await one(`select dept_id, sum(salary) from employees group by dept_id having sum(salary) > 150`)).toHaveLength(2);
    expect(await one(`select max(salary) m from employees where salary < (select max(salary) from employees)`)).toEqual([{ m: 100 }]);
    expect(await one(`select sum(salary) s from employees where false`)).toEqual([{ s: null }]);
  });

  it("window functions", async () => {
    const dense = await one<{ name: string; r: number }>(`select name, dense_rank() over (order by salary desc)::int r from employees`);
    expect(dense.find((x) => x.name === "Eli")?.r).toBe(4);
    const rank = await one<{ name: string; r: number }>(`select name, rank() over (order by salary desc)::int r from employees`);
    expect(rank.find((x) => x.name === "Eli")?.r).toBe(5);
    const lag = await one<{ name: string; prev: number }>(`select name, lag(salary) over (order by id) prev from employees`);
    expect(lag.find((x) => x.name === "Ben")?.prev).toBe(120);
    const top = await one<{ name: string }>(`with ranked as (select name, dept_id, salary, rank() over (partition by dept_id order by salary desc) r from employees where dept_id is not null) select name from ranked where r = 1 order by name`);
    expect(top.map((x) => x.name)).toEqual(["Asha", "Chen", "Dev"]);
  });

  // Second-wave questions (content/bank/db-b.ts).
  it("second-wave answers", async () => {
    const n = async (sql: string) => Number(Object.values((await one(sql))[0])[0]);
    const count = async (sql: string) => (await one(sql)).length;
    // relational fundamentals
    expect(await count(`select * from employees where dept_id is null`)).toBe(1);
    expect(await count(`select * from employees where dept_id = null`)).toBe(0);
    // joins
    expect(await count(`select e.name from employees e join departments d on e.dept_id = d.id where d.name = 'Sales'`)).toBe(2);
    expect(await count(`select e.name, d.name from employees e full outer join departments d on e.dept_id = d.id`)).toBe(6);
    expect(await count(`select e.name, m.name as manager from employees e join employees m on e.manager_id = m.id`)).toBe(3);
    expect(await one(`select m.name from employees e join employees m on e.manager_id = m.id where e.name = 'Ben'`)).toEqual([{ name: "Asha" }]);
    expect(await count(`select e.name, d.name from employees e left join departments d on e.dept_id = d.id and d.name = 'Eng'`)).toBe(5);
    expect(await count(`select e.name, d.name from employees e left join departments d on e.dept_id = d.id where d.name = 'Eng'`)).toBe(2);
    expect(await count(`select d.name from departments d where not exists (select 1 from employees e where e.dept_id = d.id)`)).toBe(1);
    expect(await count(`select e.name from employees e join employees m on e.manager_id = m.id where e.salary > m.salary`)).toBe(0);
    expect(await count(`select d.name from departments d where exists (select 1 from employees e where e.dept_id = d.id)`)).toBe(2);
    // aggregations
    expect(await n(`select count(distinct dept_id) from employees`)).toBe(2);
    expect(await n(`select sum(salary) from employees`)).toBe(470);
    expect(await n(`select avg(salary) from employees`)).toBe(94);
    expect(await count(`select dept_id, count(*) from employees group by dept_id`)).toBe(3);
    expect(await one(`select d.name, sum(e.salary)::int s from employees e join departments d on e.dept_id = d.id group by d.name order by d.name`))
      .toEqual([{ name: "Eng", s: 220 }, { name: "Sales", s: 180 }]);
    expect(await count(`select dept_id, count(*) from employees group by dept_id having count(*) >= 2`)).toBe(2);
    expect(await n(`select count(*) filter (where salary >= 100) from employees`)).toBe(2);
    expect(await n(`select min(salary) from employees where dept_id is null`)).toBe(70);
    expect(await n(`select count(*) from (select salary from employees group by salary) s`)).toBe(4);
    // CTEs and window functions
    const pick = async (sql: string, name: string) => Number((await one<Record<string, unknown>>(sql)).find((r) => r.name === name)?.v);
    expect(await pick(`select name, row_number() over (order by salary desc, id) v from employees`, "Dev")).toBe(4);
    expect(await pick(`select name, dense_rank() over (order by salary desc) v from employees`, "Chen")).toBe(3);
    expect(await pick(`select name, sum(salary) over (order by id) v from employees`, "Chen")).toBe(310);
    expect(await pick(`select name, lead(salary) over (order by id) v from employees`, "Chen")).toBe(90);
    expect(await pick(`select name, avg(salary) over (partition by dept_id) v from employees`, "Ben")).toBe(110);
    expect(await n(`with recursive reports as (select id from employees where manager_id = 1 union all select e.id from employees e join reports r on e.manager_id = r.id) select count(*) from reports`)).toBe(3);
    expect(await pick(`select name, ntile(2) over (order by id) v from employees`, "Chen")).toBe(1);
    expect(await pick(`select name, salary - lag(salary) over (order by id) v from employees`, "Dev")).toBe(0);
    expect(await pick(`select name, sum(salary) over (order by salary) v from employees`, "Chen")).toBe(250);
  });

  it("optimistic locking", async () => {
    await db.exec(`create table docs (id int primary key, body text, version int); insert into docs values (1, 'a', 4);`);
    const r = await db.query(`update docs set body = 'b', version = 5 where id = 1 and version = 3`);
    expect(r.affectedRows).toBe(0);
    const ok = await db.query(`update docs set body = 'b', version = 5 where id = 1 and version = 4`);
    expect(ok.affectedRows).toBe(1);
  });
});
