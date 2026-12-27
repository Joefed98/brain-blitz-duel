/** A match object's SQLite rows (src/lib/live/field/rows.ts), and its errand to the main app once it is over (../../../src/lib/live/match/tell.ts). */
import type { LiveRows } from "@/lib/live/field/rows";
import type { Errand } from "@/lib/live/match/tell";

/** Between the match's head and its journal (rows.ts). */
const ERRAND = 2;

export class SqlRows implements LiveRows {
  /** `table`: its own name, never a caller's words. */
  constructor(private readonly sql: SqlStorage, private readonly table: "field" | "rows") {
    sql.exec(`CREATE TABLE IF NOT EXISTS ${table} (id INTEGER PRIMARY KEY, body TEXT NOT NULL)`);
  }
  read(id: number): string | null {
    const row = this.sql.exec(`SELECT body FROM ${this.table} WHERE id = ?`, id).toArray()[0];
    return row ? String(row["body"]) : null;
  }
  write(id: number, text: string): void {
    this.sql.exec(`INSERT OR REPLACE INTO ${this.table} (id, body) VALUES (?, ?)`, id, text);
  }
  from(id: number, before: number): string[] {
    return this.sql.exec(`SELECT body FROM ${this.table} WHERE id >= ? AND id < ? ORDER BY id`, id, before).toArray().map((row) => String(row["body"]));
  }
  erase(id: number, before: number): void {
    this.sql.exec(`DELETE FROM ${this.table} WHERE id >= ? AND id < ?`, id, before);
  }
  errand(): Errand | null {
    const text = this.read(ERRAND);
    return text === null ? null : (JSON.parse(text) as Errand);
  }
  saveErrand(errand: Errand): void {
    this.write(ERRAND, JSON.stringify(errand));
  }
}
