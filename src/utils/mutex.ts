export class Mutex {
  private _lock: Promise<void> = Promise.resolve();

  async lock(): Promise<() => void> {
    let begin: () => void;
    const prom = new Promise<void>(res => (begin = res));
    const old = this._lock;
    this._lock = (async () => {
      await old;
      await prom;
    })();
    return () => {
      begin!();
    };
  }
}