// The slice of Node's built-in `node:sqlite` the test database uses. The app has no Node
// types (it runs in a webview), so only this module is declared.
declare module 'node:sqlite' {
  interface StatementSync {
    all(...params: unknown[]): unknown[];
    run(...params: unknown[]): unknown;
  }
  export class DatabaseSync {
    constructor(path: string);
    prepare(sql: string): StatementSync;
    exec(sql: string): void;
  }
}
