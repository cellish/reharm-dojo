#!/usr/bin/env python3
"""Check that saved data reads and writes exactly as before the move to DojoUI (QUEUE T70).

  uv run --with playwright python tools/storage-check.py                 compare with the fixtures
  uv run --with playwright python tools/storage-check.py --old DIR       also open the new saves in an older checkout
  uv run --with playwright python tools/storage-check.py --make DIR      (re)make the fixtures with an older checkout

The fixtures (test/fixtures/storage/*.json) were made by the version before T70 (a78f9a0). For each raw
localStorage state below they record every rehamo:* key after loading the page and after a fixed run of
edits (a chord changed in reharm mode, harmonisation mode and a chord there, resetting the course, another
key, the user's song). The user's songs include one typed before core 0.6.0, whose bare "dim" becomes
"dim7" once on load (T20). This script repeats the steps on the current app in headless Chromium and
compares the strings. With --old it opens the current app's saves in the older checkout: it must load
them without errors and leave them as they are (D25).
  git worktree add /tmp/rh-old a78f9a0   (then git worktree remove)

test/fixtures/storage/from-main.json is the saves the published version (main 4b28560, 2026-12) left after
the same steps on the 'full' state, and what dev must read from them (D25, QUEUE T140). The only change
allowed is the one-time "dim" -> "dim7" migration of an old user song. Make it again with
  (extract main with git archive) uv run --with playwright python tools/storage-check.py --make-main DIR
"""
import functools, http.server, json, os, socketserver, sys, threading

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FIX = os.path.join(ROOT, 'test', 'fixtures', 'storage')
J = lambda o: json.dumps(o, ensure_ascii=False)
OLD_SONG = {'id': 'uold', 'name': '古い曲', 'bpb': 4, 'slot': 4, 'mode': 'major', 'src': 'C', 'origKey': 'C', 'pickup': '',
            'bars': ['C4:4', 'D4:4', 'E4:4', 'F4:4'], 'chords': 'C Cdim | C#dim/E Bbdim7 | Dm7 - | G7',
            'raw': {'melody': 'C4:4 | D4:4 | E4:4 | F4:4', 'chords': 'C Cdim |\nC#dim/E Bbdim7 | Dm7 - | G7', 'pickup': '', 'phrases': ''}}
NEW_SONG = dict(OLD_SONG, id='unew', name='新しい曲', chordsV=2, chords='C Cdim | D | E | F',
                raw=dict(OLD_SONG['raw'], chords='C Cdim | D - | E - | F -'))
CASES = {
    'empty': {},
    'full': {'rehamo:songs': J([OLD_SONG, NEW_SONG]), 'rehamo:uold': J([{'s': 0, 'l': 4, 'root': 'C', 'q': 'dim7'}]),
             'rehamo:last': J('twinkle'), 'rehamo:key:twinkle': J('G'), 'rehamo:roman': 'true', 'rehamo:mix': '30',
             'rehamo:style': J('bossa'), 'rehamo:loop': 'true', 'rehamo:autoplay': 'false', 'rehamo:la': 'true', 'rehamo:intro': 'true',
             # removed by resetCourse() in harmonisation mode
             'rehamo:htask:twinkle': J('flow'), 'rehamo:hcstep:twinkle': '3'},
    'broken': {'rehamo:songs': '{oops', 'rehamo:mix': '"abc"', 'rehamo:p:twinkle': '[1,2]', 'rehamo:key:twinkle': 'null',
               'rehamo:last': J('nosuchsong'), 'rehamo:twinkle': '{"x":1}', 'rehamo:harm': '0'},
}
STEPS = """() => {
  const fire = (id, v) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('change')); };
  setChord(1, {root: 'F', q: 'maj7'});
  document.querySelector('[data-mode="harm"]').click();
  setChord(0, {root: 'C', q: 'maj7'});
  resetCourse();
  fire('keySel', document.getElementById('keySel').options[2].value);
  document.querySelector('[data-mode="reharm"]').click();
  if (typeof SONGS !== 'undefined' && SONGS.uold) loadSong('uold');
}"""
INIT = """(() => { let s = 12345; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const t0 = 1700000000000; Date.now = () => t0; })();"""


def serve(directory):
    class Q(http.server.SimpleHTTPRequestHandler):
        extensions_map = dict(http.server.SimpleHTTPRequestHandler.extensions_map, **{'.js': 'text/javascript', '.wasm': 'application/wasm'})
        def log_message(self, *a): pass
        def end_headers(self): self.send_header('Cache-Control', 'no-store'); super().end_headers()
    socketserver.ThreadingTCPServer.allow_reuse_address = True
    socketserver.ThreadingTCPServer.request_queue_size = 128   # the page asks for ~35 files at once
    s = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(Q, directory=directory))
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return s


def url0(s):
    return f'http://127.0.0.1:{s.server_address[1]}/'


def snap(pg):
    return pg.evaluate("() => Object.fromEntries(Object.keys(localStorage).filter((k) => k.startsWith('rehamo:')).sort().map((k) => [k, localStorage.getItem(k)]))")


def run(b, base, storage, steps=True):
    ctx = b.new_context(viewport={'width': 1280, 'height': 900})
    ctx.add_init_script(INIT)
    pg = ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
    pg.goto(base + 'css/style.css')   # same origin, no app code: set the storage before the app starts
    pg.evaluate('(s) => { localStorage.clear(); for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); }', storage)
    pg.goto(base + 'index.html')
    pg.wait_for_timeout(1200)
    out = {'loaded': snap(pg)}
    if steps:
        pg.evaluate(STEPS)
        pg.wait_for_timeout(300)
        out['saved'] = snap(pg)
    ctx.close()
    return out, errs


def main():
    from playwright.sync_api import sync_playwright
    args = sys.argv[1:]
    make = args[args.index('--make') + 1] if '--make' in args else None
    make_main = args[args.index('--make-main') + 1] if '--make-main' in args else None
    old = args[args.index('--old') + 1] if '--old' in args else None
    if make_main:   # run the published version, then record what the current app reads from its saves
        pub, mine = serve(make_main), serve(ROOT)
        with sync_playwright() as p:
            b = p.chromium.launch()
            got, errs = run(b, url0(pub), CASES['full'])
            back, errs2 = run(b, url0(mine), got['saved'], steps=False)
            b.close()
        with open(os.path.join(FIX, 'from-main.json'), 'w', encoding='utf-8') as f:
            json.dump({'storage': got['saved'], 'loaded': back['loaded']}, f, ensure_ascii=False, indent=1)
        print('made from-main', errs, errs2)
        return
    here = serve(make or ROOT)
    other = serve(old) if old else None
    url = lambda s: f'http://127.0.0.1:{s.server_address[1]}/'
    bad = 0
    with sync_playwright() as p:
        b = p.chromium.launch()
        for name, storage in CASES.items():
            got, errs = run(b, url(here), storage)
            path = os.path.join(FIX, name + '.json')
            if make:
                os.makedirs(FIX, exist_ok=True)
                with open(path, 'w', encoding='utf-8') as f:
                    json.dump({'storage': storage, **got}, f, ensure_ascii=False, indent=1)
                print(f'made {name}' + (f'  page errors: {errs}' if errs else ''))
                continue
            want = json.load(open(path, encoding='utf-8'))
            diffs = [k for k in ('loaded', 'saved') if got[k] != want[k]]
            if errs: diffs.append('page errors: ' + '; '.join(errs))
            if other:
                back, errs2 = run(b, url(other), got['saved'], steps=False)
                if errs2: diffs.append('old version: page errors: ' + '; '.join(errs2))
                if back['loaded'] != got['saved']: diffs.append('old version changed the saves on load')
            bad += bool(diffs)
            print(('ok   ' if not diffs else 'FAIL ') + name + ('' if not diffs else '  ' + ', '.join(diffs)))
        fm = os.path.join(FIX, 'from-main.json')
        if not make and os.path.exists(fm):
            want = json.load(open(fm, encoding='utf-8'))
            got, errs = run(b, url(here), want['storage'], steps=False)
            diffs = (['loaded'] if got['loaded'] != want['loaded'] else []) + (['page errors: ' + '; '.join(errs)] if errs else [])
            bad += bool(diffs)
            print(('ok   ' if not diffs else 'FAIL ') + 'from-main' + ('' if not diffs else '  ' + ', '.join(diffs)))
        b.close()
    sys.exit(1 if bad else 0)


if __name__ == '__main__':
    main()
