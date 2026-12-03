/* ==========================================================
 * 백지탈출 — runner/py-runner.js
 * 화면 쪽에서 Python Worker 를 다루는 도우미
 *
 *   const runner = new Baekji.PyRunner();
 *   await runner.load();                       // 처음 한 번만 Pyodide 를 불러와요 (수 MB)
 *   const r = await runner.run(code, ['17'], { timeout: 3000, onOut });
 *   // r.ok / r.type / r.msg / r.line / r.traceback / r.locals / r.stdout / r.timeout
 * ========================================================== */
(function (global) {
  'use strict';
  const B = global.Baekji;
  // 필요할 때만 불러오는 브라우저용 Python (Pyodide 공식 CDN)
  const DEFAULT_URL = 'https://cdn.jsdelivr.net/pyodide/v0.29.5/full/';
  const LOAD_TIMEOUT = 90000;

  class PyRunner {
    constructor() {
      this.worker = null;
      this.ready = null;
    }

    indexURL() {
      // 테스트할 때 다른 주소를 쓰고 싶으면 window.BAEKJI_PYODIDE_URL 을 정해두면 돼요
      return global.BAEKJI_PYODIDE_URL || DEFAULT_URL;
    }

    get isReady() { return !!this.worker && this._loaded === true; }

    makeWorker() {
      if (global.location && global.location.protocol !== 'file:') {
        try { return new Worker('runner/py-worker.js'); } catch (e) { /* 아래 Blob 방식으로 */ }
      }
      if (global.BaekjiPyWorkerMain) {
        const src = '(' + global.BaekjiPyWorkerMain.toString() + ')();';
        const url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
        return new Worker(url);
      }
      throw new Error('worker-unavailable');
    }

    /** Pyodide 불러오기 (이미 불러왔으면 바로 끝나요) */
    load() {
      if (this.ready) return this.ready;
      this._loaded = false;
      this.ready = new Promise((resolve, reject) => {
        let w;
        try { w = this.makeWorker(); } catch (e) { this.ready = null; reject(e); return; }
        this.worker = w;
        const fail = (why) => {
          clearTimeout(timer);
          try { w.terminate(); } catch (e) { /* 무시 */ }
          if (this.worker === w) this.worker = null;
          this.ready = null;
          reject(new Error(why));
        };
        const timer = setTimeout(() => fail('load-timeout'), LOAD_TIMEOUT);
        w.onmessage = (e) => {
          const d = e.data || {};
          if (d.type === 'ready') { clearTimeout(timer); this._loaded = true; resolve(); }
          else if (d.type === 'load-error') fail(d.message || 'load-error');
        };
        w.onerror = (e) => { if (e && e.preventDefault) e.preventDefault(); fail((e && e.message) || 'worker-error'); };
        w.postMessage({ type: 'init', indexURL: this.indexURL() });
      });
      return this.ready;
    }

    /** Worker 를 끄고 다음 실행 때 새로 불러오게 해요 (무한 루프 강제 종료) */
    kill() {
      if (this.worker) { try { this.worker.terminate(); } catch (e) { /* 무시 */ } }
      this.worker = null;
      this.ready = null;
      this._loaded = false;
    }

    async run(code, inputs, opts) {
      const o = opts || {};
      await this.load();
      const w = this.worker;
      return new Promise((resolve) => {
        let out = '';
        const timer = setTimeout(() => {
          this.kill();
          resolve({ ok: false, timeout: true, type: 'Timeout', stdout: out, locals: [] });
        }, o.timeout || 3000);
        w.onmessage = (e) => {
          const d = e.data || {};
          if (d.type === 'out') {
            if (out.length < (o.maxOut || 20000)) out += d.text;
            if (o.onOut) o.onOut(d.text);
          } else if (d.type === 'done') {
            clearTimeout(timer);
            resolve(d.result);
          }
        };
        w.onerror = (e) => {
          clearTimeout(timer);
          if (e && e.preventDefault) e.preventDefault();
          this.kill();
          resolve({ ok: false, type: 'InternalError', msg: (e && e.message) || '', traceback: (e && e.message) || '', stdout: out, locals: [] });
        };
        w.postMessage({ type: 'run', code, inputs: inputs || [], maxOut: o.maxOut || 20000 });
      });
    }
  }

  B.PyRunner = PyRunner;
})(typeof window !== 'undefined' ? window : globalThis);
