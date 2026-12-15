"""Genera la guía de instalación de Nucleon en cada idioma, dentro de docs/.

Uso: python3 site-src/build.py
"""
import json
import os
import re

from strings import LANGS

HERE = os.path.dirname(os.path.abspath(__file__))
DOCS = os.path.join(HERE, '..', 'docs')
SITE = 'https://nucleon.mailerfind.com'

template = open(os.path.join(HERE, 'template.html'), encoding='utf-8').read()
css = open(os.path.join(HERE, 'style.css'), encoding='utf-8').read().strip()

ORDER = ['en', 'es', 'fr', 'it', 'pt-br']
LANG_PREFIX = {'es': 'es', 'fr': 'fr', 'it': 'it', 'pt': 'pt-br'}

# La versión en inglés vive en la raíz, como en mailerfind.com. Si el navegador
# está en otro idioma de la guía y la persona no ha elegido uno, la lleva a él.
REDIRECT = """<script>
(function(){try{
  var saved=localStorage.getItem('nucleon-lang');
  var map=%s, target=null;
  if(saved){target=saved==='en'?null:saved}
  else{var ls=navigator.languages||[navigator.language||''];
    for(var i=0;i<ls.length;i++){var k=(ls[i]||'').slice(0,2).toLowerCase();
      if(k==='en')break; if(map[k]){target=map[k];break}}}
  if(target)location.replace('/'+target+'/'+location.hash);
}catch(e){}})();
</script>""" % json.dumps(LANG_PREFIX)

hreflang = '\n'.join(
    f'<link rel="alternate" hreflang="{LANGS[c]["html_lang"]}" href="{SITE}{LANGS[c]["path"]}">'
    for c in ORDER
) + f'\n<link rel="alternate" hreflang="x-default" href="{SITE}/">'

CURRENT = ' aria-current="true"'

INFO_ICON = ('<svg viewBox="0 0 20 20" fill="none" stroke="#3f7bfa" stroke-width="1.8">'
             '<circle cx="10" cy="10" r="8"/><path d="M10 9v5M10 6.2v.1" stroke-linecap="round"/></svg>')

for code in ORDER:
    t = dict(LANGS[code])
    t['css'] = css
    t['hreflang'] = hreflang
    t['redirect'] = REDIRECT if code == 'en' else ''
    t['privacy_url'] = 'https://mailerfind.com/privacy-policy/'
    t['terms_url'] = 'https://mailerfind.com/terms-and-conditions/'
    t['copy_json'] = json.dumps(t['copy'], ensure_ascii=False)
    t['copied_json'] = json.dumps(t['copied'], ensure_ascii=False)
    t['ui_note_block'] = (
        f'    <div class="callout">{INFO_ICON}<p>{t["ui_note"]}</p></div>' if t.get('ui_note') else ''
    )
    t['lang_links'] = ''.join(
        f'<a href="{LANGS[c]["path"]}" hreflang="{LANGS[c]["html_lang"]}" lang="{LANGS[c]["html_lang"]}" '
        f'data-lang="{c}"{CURRENT if c == code else ""}>{LANGS[c]["lang_name"]}</a>'
        for c in ORDER
    )

    def fill(m):
        key = m.group(1)
        if key not in t:
            raise KeyError(f'{code}: falta el texto "{key}"')
        return t[key]

    html = re.sub(r'\[\[(\w+)\]\]', fill, template)
    out_dir = DOCS if code == 'en' else os.path.join(DOCS, code)
    os.makedirs(out_dir, exist_ok=True)
    with open(os.path.join(out_dir, 'index.html'), 'w', encoding='utf-8') as f:
        f.write(html)
    print(f'{code}: {os.path.relpath(os.path.join(out_dir, "index.html"), os.path.join(HERE, ".."))}')

# Mapa del sitio para buscadores
with open(os.path.join(DOCS, 'sitemap.xml'), 'w', encoding='utf-8') as f:
    f.write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n')
    for c in ORDER:
        f.write(f'  <url><loc>{SITE}{LANGS[c]["path"]}</loc></url>\n')
    f.write('</urlset>\n')
