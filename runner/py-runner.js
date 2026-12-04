/* ==========================================================
 * 백지탈출 — runner/py-runner.js
 * 화면 쪽에서 Python Worker 를 다루는 도우미
 *
 *   const runner = new Baekji.PyRunner();
 *   await runner.load();                       // 처음 한 번만 Pyodide 를 불러와요 (수 MB)
 *   const r = await runner.run(code, ['17'], { timeout: 3000, seed: 1234, onOut });
 *   // r.ok / r.type / r.msg / r.line / r.traceback / r.locals / r.stdout / r.segs / r.timeout
 *   // r.type === 'InputEnd' 이면 input()이 값을 기다리는 중 → r.prompt (질문 문구)
 *   // timeout 은 '한 번 실행할 때'마다 따로 재요 (입력을 기다리는 시간은 실행 밖이라 안 들어가요)
 *   runner.stop()  // 지금 실행을 멈춰요 (Worker를 끄고 다음 실행 때 다시 준비)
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

    /** 지금 실행 중인 것을 멈춰요 ([그만하기]) */
    stop() {
      if (this._cancel) this._cancel();
    }

    async run(code, inputs, opts) {
      const o = opts || {};
      await this.load();
      const w = this.worker;
      return new Promise((resolve) => {
        let out = '';
        const segs = [];
        const push = (kind, text) => {
          if (out.length >= (o.maxOut || 20000)) return;
          out += text;
          const last = segs[segs.length - 1];
          if (last && last[0] === kind) last[1] += text; else segs.push([kind, text]);
        };
        const finish = (r) => { clearTimeout(timer); this._cancel = null; resolve(r); };
        const timer = setTimeout(() => {
          this.kill();
          finish({ ok: false, timeout: true, type: 'Timeout', stdout: out, segs, locals: [] });
        }, o.timeout || 3000);
        this._cancel = () => {
          this.kill();
          finish({ ok: false, stopped: true, type: 'Stopped', stdout: out, segs, locals: [] });
        };
        w.onmessage = (e) => {
          const d = e.data || {};
          if (d.type === 'out' || d.type === 'in') {
            push(d.type === 'in' ? 'i' : 'o', d.text);
            if (o.onOut) o.onOut(d.text, d.type === 'in' ? 'i' : 'o');
          } else if (d.type === 'done') {
            finish(d.result);
          }
        };
        w.onerror = (e) => {
          if (e && e.preventDefault) e.preventDefault();
          this.kill();
          finish({ ok: false, type: 'InternalError', msg: (e && e.message) || '', traceback: (e && e.message) || '', stdout: out, segs, locals: [] });
        };
        w.postMessage({ type: 'run', code, inputs: inputs || [], maxOut: o.maxOut || 20000, seed: typeof o.seed === 'number' ? o.seed : null });
      });
    }
  }

  B.PyRunner = PyRunner;
})(typeof window !== 'undefined' ? window : globalThis);
