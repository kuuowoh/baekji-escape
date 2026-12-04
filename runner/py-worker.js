/* ==========================================================
 * 백지탈출 — runner/py-worker.js
 * 브라우저 안에서 Python 을 실행하는 Web Worker (Pyodide 사용)
 *
 * - 화면(메인 스레드)이 멈추지 않게 Worker 안에서 실행해요.
 * - 무한 루프는 메인 스레드가 3초 뒤 Worker 를 통째로 꺼서 멈춰요 (py-runner.js).
 * - input() 은 받은 입력값(미리 적은 값 + 콘솔에서 이어 친 값)을 차례로 읽어요.
 *   값이 모자라면 에러 대신 'InputEnd'와 그 질문(prompt)을 돌려줘요 → 화면이 콘솔에 입력칸을 띄워요.
 * - seed 를 받으면 실행 직전에 random.seed(seed) 를 몰래 넣어요 (같은 판이면 랜덤 결과가 똑같게).
 *   사용자 코드에는 보이지 않고, 줄 번호도 바뀌지 않아요.
 * - 출력은 조각(segs)으로도 돌려줘요: ['o', 화면 출력] / ['i', 사용자가 입력한 값] → 입력값만 다른 색으로
 * - 에러가 나면 진짜 Traceback 모양의 메시지와, 그 순간 상자(변수) 값을 돌려줘요.
 *
 * 이 파일은 두 가지로 쓰여요.
 *   1) 웹 주소(http/https)로 열면: new Worker('runner/py-worker.js') 로 그대로 실행
 *   2) index.html 을 더블클릭(file://)으로 열면: 브라우저 보안 때문에 Worker 파일을 못 읽어서,
 *      <script> 로 불러온 아래 workerMain 함수를 Blob Worker 로 만들어 실행해요.
 * ========================================================== */
(function () {
  'use strict';

  /** Worker 안에서 돌아갈 코드 (바깥 변수를 쓰지 않아야 Blob 으로도 돌아가요) */
  function workerMain() {
    var pyodide = null;

    // Python 쪽 실행 도우미. String.raw 라서 \n 같은 글자가 그대로 Python 에 전달돼요.
    var HARNESS = String.raw`
import sys, builtins, json, types

_USER = '<내 코드>'

class _BaekjiInputEnd(Exception):
    pass

def _short(v, n=80):
    try:
        r = repr(v)
    except Exception:
        r = '<보여줄 수 없는 값>'
    return r if len(r) <= n else r[:n - 1] + '…'

def _kind(v):
    return 'bool' if isinstance(v, bool) else type(v).__name__

def _locals(frame):
    out = []
    for k, v in list(frame.f_locals.items()):
        if k.startswith('__') or isinstance(v, types.ModuleType):
            continue
        item = {'name': k, 'type': _kind(v), 'repr': _short(v)}
        if isinstance(v, types.FunctionType):
            item['repr'] = '<레시피 ' + k + '>'
        elif isinstance(v, type):
            item['repr'] = '<틀 ' + k + '>'
        if isinstance(v, (list, tuple, str, dict, set)):
            item['len'] = len(v)
        out.append(item)
    return out[:40]

def __baekji_run(src, inputs, max_out, seed=None):
    inputs = [str(x) for x in inputs]
    st = {'n': 0, 'cut': False, 'used': 0, 'prompt': ''}
    buf = []
    segs = []

    def _seg(kind, s):
        if segs and segs[-1][0] == kind:
            segs[-1][1] += s
        else:
            segs.append([kind, s])

    class _W:
        def write(self, s):
            s = str(s)
            if st['cut']:
                return len(s)
            room = max_out - st['n']
            if len(s) > room:
                s = s[:room]
                st['cut'] = True
            st['n'] += len(s)
            buf.append(s)
            if s:
                _seg('o', s)
                _baekji_emit(s)
            return len(s)
        def flush(self):
            pass

    w = _W()

    def _input(prompt=''):
        w.write(str(prompt))
        if not inputs:
            st['prompt'] = str(prompt)
            raise _BaekjiInputEnd()
        v = inputs.pop(0)
        st['used'] += 1
        # 입력한 값도 화면에 보이게 (진짜 터미널처럼). 조각은 'i'로 따로 표시해요.
        if not st['cut']:
            room = max_out - st['n']
            shown = v[:max(0, room)]
            st['n'] += len(shown) + 1
            buf.append(shown + '\n')
            _seg('i', shown)
            _seg('o', '\n')
            _baekji_emit_in(shown)
            _baekji_emit('\n')
        return v

    lines = src.split('\n')
    def line_text(n):
        return lines[n - 1] if n and 0 < n <= len(lines) else ''

    old = (sys.stdout, sys.stderr, builtins.input)
    sys.stdout = w
    sys.stderr = w
    builtins.input = _input
    g = {'__name__': '__main__', '__builtins__': builtins}
    res = {'ok': True}
    if seed is not None:
        import random as _baekji_random
        _baekji_random.seed(seed)
    try:
        code = compile(src, _USER, 'exec')
        exec(code, g)
    except SystemExit:
        pass
    except SyntaxError as e:
        tb = ['  File "%s", line %s' % (_USER, e.lineno)]
        txt = (e.text or line_text(e.lineno) or '').rstrip('\n')
        if txt.strip():
            stripped = txt.lstrip()
            tb.append('    ' + stripped)
            if e.offset:
                col = max(0, e.offset - 1 - (len(txt) - len(stripped)))
                width = 1
                end = getattr(e, 'end_offset', None)
                if end and getattr(e, 'end_lineno', None) == e.lineno and end > e.offset:
                    width = end - e.offset
                tb.append('    ' + ' ' * col + '^' * width)
        tb.append('%s: %s' % (type(e).__name__, e.msg))
        res = {'ok': False, 'type': type(e).__name__, 'msg': e.msg, 'line': e.lineno, 'offset': e.offset,
               'traceback': '\n'.join(tb), 'locals': [], 'frames': []}
    except BaseException as e:
        t = e.__traceback__
        last = None
        frames = []
        while t is not None:
            if t.tb_frame.f_code.co_filename == _USER:
                frames.append({'line': t.tb_lineno, 'func': t.tb_frame.f_code.co_name})
                last = t
            t = t.tb_next
        is_end = isinstance(e, _BaekjiInputEnd)
        name = 'InputEnd' if is_end else type(e).__name__
        msg = '' if is_end else str(e)
        tb = ['Traceback (most recent call last):']
        for f in frames:
            tb.append('  File "%s", line %d, in %s' % (_USER, f['line'], f['func']))
            lt = line_text(f['line']).strip()
            if lt:
                tb.append('    ' + lt)
        tb.append('EOFError: 입력값이 모자라요 (input()이 읽을 값이 더 없어요)' if is_end else name + (': ' + msg if msg else ''))
        res = {'ok': False, 'type': name, 'msg': msg,
               'line': frames[-1]['line'] if frames else None,
               'func': frames[-1]['func'] if frames else None,
               'traceback': '\n'.join(tb),
               'locals': _locals(last.tb_frame) if last else [], 'frames': frames}
        if is_end:
            res['inputsUsed'] = st['used']
            res['prompt'] = st['prompt']
    finally:
        sys.stdout, sys.stderr, builtins.input = old
    res['stdout'] = ''.join(buf)
    res['segs'] = segs
    res['cut'] = st['cut']
    return json.dumps(res, ensure_ascii=False)
`;

    self.onmessage = function (e) {
      var m = e.data || {};
      if (m.type === 'init') {
        (async function () {
          try {
            importScripts(m.indexURL + 'pyodide.js');
            pyodide = await self.loadPyodide({ indexURL: m.indexURL });
            // print 가 쓸 때마다 화면으로 조금씩 보내요 (무한 루프로 멈춰도 그때까지의 출력은 보이게)
            pyodide.globals.set('_baekji_emit', function (s) { self.postMessage({ type: 'out', text: String(s) }); });
            pyodide.globals.set('_baekji_emit_in', function (s) { self.postMessage({ type: 'in', text: String(s) }); });
            pyodide.runPython(HARNESS);
            self.postMessage({ type: 'ready' });
          } catch (err) {
            self.postMessage({ type: 'load-error', message: String((err && err.message) || err) });
          }
        })();
      } else if (m.type === 'run') {
        var fn = null;
        try {
          fn = pyodide.globals.get('__baekji_run');
          var seed = typeof m.seed === 'number' ? m.seed : null;
          var res = fn(String(m.code), m.inputs || [], m.maxOut || 20000, seed);
          self.postMessage({ type: 'done', result: JSON.parse(res) });
        } catch (err) {
          self.postMessage({ type: 'done', result: { ok: false, type: 'InternalError', msg: String(err), traceback: String(err), stdout: '', locals: [] } });
        } finally {
          if (fn && fn.destroy) fn.destroy();
        }
      }
    };
  }

  if (typeof window === 'undefined' && typeof importScripts === 'function') {
    workerMain(); // Worker 로 실행됐을 때
  } else if (typeof window !== 'undefined') {
    window.BaekjiPyWorkerMain = workerMain; // 페이지에 <script>로 불러왔을 때 (file:// 대비)
  }
})();
