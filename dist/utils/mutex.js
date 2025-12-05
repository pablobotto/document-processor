"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Mutex = void 0;
class Mutex {
    constructor() {
        this._lock = Promise.resolve();
    }
    async lock() {
        let begin;
        const prom = new Promise(res => (begin = res));
        const old = this._lock;
        this._lock = (async () => {
            await old;
            await prom;
        })();
        return () => {
            begin();
        };
    }
}
exports.Mutex = Mutex;
//# sourceMappingURL=mutex.js.map