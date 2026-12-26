"""Bundle the Python tool contracts and the three pages, once per language. No database access.

The words are in text/<language>.txt, one "key = value" per line. The owner may edit them, then run this and deploy.
"""
import base64
import hashlib
import html
import json
from pathlib import Path
import re
import sys

root = Path(__file__).resolve().parent
# English is the base: it comes first, the others are checked against it, and it is shown when no language fits.
LANGS = ['en', 'ja', 'zh-Hans', 'zh-Hant', 'ko', 'es', 'fr', 'de', 'pt']


def words(lang):
    lines = (root/'text'/f'{lang}.txt').read_text().splitlines()
    return {k: v.replace('\\n', '\n') for k, v in (line.split(' = ', 1) for line in lines if line.strip())}


def fill(page, text, lang):
    """Every word is escaped. Only the language links are markup."""
    links = ' '.join(f'<a href="?lang={x}" lang="{x}" hreflang="{x}"{" aria-current=true" if x == lang else ""}>{words(x)["name"]}</a>' for x in LANGS)
    page = page.replace('{{langs}}', links).replace('{{lang}}', lang)
    # {{key:AI}} leaves the place of the app's name to the Worker, which knows who is asking.
    return re.sub(r'\{\{(\w+)(:AI)?\}\}', lambda m: html.escape(text[m[1]].replace('{0}', '%AI%') if m[2] else text[m[1]]).replace('\n', '<br>'), page)


def bundle(name, script, lang):
    text, js = words(lang), (root/script).read_text()
    used = {k: text[k] for k in sorted(set(re.findall(r'\bT\.(\w+)', js)))}
    js = f'const LANG={json.dumps(lang)},T={json.dumps(used, ensure_ascii=False)};\n'.replace('<', '\\u003c') + js
    page = fill((root/name).read_text(), text, lang).replace(f'<script src="{script}"></script>', '<script>'+js+'</script>')
    return [page, base64.b64encode(hashlib.sha256(js.encode()).digest()).decode()]


def instructions(lang, key):
    """The message for Muse, exactly as the public page shows it once a key is issued."""
    text = words(lang)
    rule = re.search(r'id="rule">(.*?)</p>', fill((root/'index.html').read_text(), text, lang), re.S)[1]
    blank = text['token'] + text['blank']
    rule = html.unescape(rule)
    if rule.count(blank) != 1:
        raise RuntimeError('The instructions need exactly one token line.')
    return rule.replace(blank, text['token'] + key)


def check():
    base = words(LANGS[0])
    for lang in LANGS:
        text = words(lang)
        if list(text) != list(base):
            raise RuntimeError(f'{lang}: the keys differ from {LANGS[0]}: {set(text) ^ set(base) or "order"}')
        for k, v in text.items():
            if not v.strip() or sorted(re.findall(r'\{\d\}', v)) != sorted(re.findall(r'\{\d\}', base[k])):
                raise RuntimeError(f'{lang}: {k} is empty or has other placeholders than {LANGS[0]}')


def main():
    sys.path.insert(0, str(root.parent))
    from onememo import TOOLS
    check()
    tools = [info for info, _ in TOOLS.values()]
    pages = [{lang: bundle(*files, lang) for lang in LANGS} for files in (('index.html', 'copy.js'), ('my.html', 'my.js'), ('link.html', 'link.js'))]
    # The address of the film changes with the film, so nobody keeps seeing an old one.
    film = hashlib.sha256(b''.join((root/'public'/x).read_bytes() for x in ('film.mp4', 'film.jpg'))).hexdigest()[:12]
    pages[0] = {lang: [page.replace('%FILM%', film), code] for lang, (page, code) in pages[0].items()}
    # The Worker counts memos by the same kinds that My Page draws.
    kinds = re.search(r'^const kinds = \[\[.*?\]\];$', (root/'my.js').read_text(), re.S | re.M)[0]
    (root/'dist').mkdir(exist_ok=True)
    (root/'dist/worker.mjs').write_text('const [tools,film,guides,mines,links] = '+json.dumps([tools, film, *pages])+';\n'+kinds+'\n'+(root/'worker.mjs').read_text())


if __name__ == '__main__':
    main()
