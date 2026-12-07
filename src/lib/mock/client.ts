// Cliente mock com a mesma "forma" do supabase-js para o subconjunto de
// métodos usados no app. Permite rodar o front-end sem backend real.

import { store, MOCK_USER, type TableName } from "./store";

type Row = Record<string, unknown>;
type Result<T> = { data: T; error: null };

const n = (v: unknown) => Number(v) || 0;

/** Espelha as colunas GENERATED ALWAYS de risk_items (ver 0002_vif_significancia.sql). */
function recompute(table: TableName, row: Row) {
  if (table !== "risk_items") return;
  row.gut = n(row.g) * n(row.u) * n(row.t);
  row.vif = n(row.cr) * n(row.lc) * n(row.ia);
  row.total = (row.gut as number) + (row.vif as number);
  row.gut2 = n(row.g2) * n(row.u2) * n(row.t2);
  row.vif2 = n(row.cr2) * n(row.lc2) * n(row.ia2);
  row.total2 = (row.gut2 as number) + (row.vif2 as number);
  row.vic = n(row.v) * n(row.i) * n(row.c);
}

/**
 * Espelha os gatilhos de risk_items (ver 0003_cadastros_monitoramento.sql):
 * no INSERT gera o identificador sequencial por organização e tipo; no UPDATE
 * o tipo e o número ficam travados.
 */
function assignSeq(row: Row) {
  const arr = store.risk_items as unknown as Row[];
  const max = arr
    .filter((r) => r.org_id === row.org_id && r.kind === row.kind)
    .reduce((m, r) => Math.max(m, Number(r.seq) || 0), 0);
  row.seq = max + 1;
}

interface Order {
  col: string;
  asc: boolean;
}

class MockQuery<T = Row> implements PromiseLike<Result<T>> {
  private filters: { col: string; test: (v: unknown) => boolean }[] = [];
  private orders: Order[] = [];
  private mode: "select" | "insert" | "update" | "delete" = "select";
  private payload: Row | null = null;
  private _single = false;
  private _maybe = false;
  private selectRel = "";

  constructor(private table: TableName) {}

  select(rel = "") {
    if (this.mode !== "insert" && this.mode !== "update") this.mode = "select";
    this.selectRel = rel;
    return this;
  }
  insert(payload: Row) {
    this.mode = "insert";
    this.payload = payload;
    return this;
  }
  update(payload: Row) {
    this.mode = "update";
    this.payload = payload;
    return this;
  }
  delete() {
    this.mode = "delete";
    return this;
  }
  eq(col: string, val: unknown) {
    this.filters.push({ col, test: (v) => v === val });
    return this;
  }
  in(col: string, vals: unknown[]) {
    this.filters.push({ col, test: (v) => vals.includes(v) });
    return this;
  }
  order(col: string, opts?: { ascending?: boolean }) {
    this.orders.push({ col, asc: opts?.ascending ?? true });
    return this;
  }
  limit() {
    return this;
  }
  single() {
    this._single = true;
    return this;
  }
  maybeSingle() {
    this._maybe = true;
    return this;
  }

  private rows() {
    const arr = store[this.table] as unknown as Row[];
    return arr.filter((r) => this.filters.every((f) => f.test(r[f.col])));
  }

  private attachRel(rows: Row[]) {
    if (this.table === "risk_items" && this.selectRel.includes("processes(")) {
      return rows.map((r) => ({
        ...r,
        processes:
          (store.processes as unknown as Row[]).find((p) => p.id === r.process_id) ??
          null,
      }));
    }
    return rows;
  }

  private run(): Result<unknown> {
    const arr = store[this.table] as unknown as Row[];

    if (this.mode === "insert") {
      const row: Row = {
        id: crypto.randomUUID(),
        created_at: new Date().toISOString(),
        ...(this.table === "risk_items"
          ? { updated_at: new Date().toISOString() }
          : {}),
        ...this.payload,
      };
      if (this.table === "risk_items" && row.seq == null) assignSeq(row);
      recompute(this.table, row);
      arr.push(row);
      if (this._single) return { data: row, error: null };
      return { data: [row], error: null };
    }

    if (this.mode === "update") {
      const matched = this.rows();
      matched.forEach((r) => {
        const locked = { kind: r.kind, seq: r.seq };
        Object.assign(r, this.payload);
        if (this.table === "risk_items") {
          Object.assign(r, locked);
          r.updated_at = new Date().toISOString();
          recompute(this.table, r);
        }
      });
      return { data: matched, error: null };
    }

    if (this.mode === "delete") {
      const keep = arr.filter(
        (r) => !this.filters.every((f) => f.test(r[f.col]))
      );
      (store[this.table] as unknown as Row[]).length = 0;
      (store[this.table] as unknown as Row[]).push(...keep);
      return { data: null, error: null };
    }

    // select
    let rows = this.rows();
    for (const o of [...this.orders].reverse()) {
      rows = rows.sort((a, b) => {
        const av = a[o.col] as number | string | null;
        const bv = b[o.col] as number | string | null;
        if (av == null) return 1;
        if (bv == null) return -1;
        if (av < bv) return o.asc ? -1 : 1;
        if (av > bv) return o.asc ? 1 : -1;
        return 0;
      });
    }
    rows = this.attachRel(rows);
    if (this._single || this._maybe) {
      return { data: rows[0] ?? null, error: null };
    }
    return { data: rows, error: null };
  }

  then<R = Result<T>>(
    resolve: (value: Result<T>) => R | PromiseLike<R>
  ): PromiseLike<R> {
    return Promise.resolve(this.run() as Result<T>).then(resolve);
  }
}

export function createMockClient() {
  return {
    from(table: TableName) {
      return new MockQuery(table);
    },
    auth: {
      async getUser() {
        return { data: { user: MOCK_USER }, error: null };
      },
      async signInWithPassword() {
        return { data: {}, error: null };
      },
      async signUp() {
        return { data: { session: {} }, error: null };
      },
      async signOut() {
        return { error: null };
      },
    },
  };
}
