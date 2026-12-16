"""La puerta de toda la web (pedida el 16-12-2026): en cada carpeta se publica una pantalla que pide el código y la página entera cifrada.

  docs/            la de Daniel (la instala web/instalar.sh)          sin cifrar: web/out/index.html
  docs/cristina/   la de Cristina (la publica web/cristina/construir.py)   sin cifrar: web/cristina/out/pagina.html
  docs/anterior/   la web antigua                                     sin cifrar: web/datos/corpus_web_antigua.html
En cada una: index.html es la puerta, sin ningún dato, y pagina.bin la página, comprimida y cifrada (AES-GCM de 256 bits).

Un solo código para las tres. La llave se guarda en sessionStorage: se borra al cerrar la página, sirve para pasar de una a otra y, si el
navegador recupera la pestaña, caduca a los 5 minutos. El temario y el planning piden su propio código (temario_web.py).
El código no se escribe en el repositorio: vive en el taller de Cristina (plan/clave_pagina.txt, usuario de Daniel). La llave que sale de él está
también en datos/cristina/privado/llave_pagina.txt, la carpeta común de los dos usuarios del Mac. Sin llave se para: nunca se publica sin cifrar.
Al cambiar el código: cambiar clave_pagina.txt, borrar puerta_sal.txt y volver a cerrar las tres desde el usuario de Daniel.

Uso: puerta.py <página.html> <carpeta de docs>    la cierra ahí
     puerta.py --abre <carpeta de docs>           escribe la página sin cifrar por la salida (para comparar)"""
import base64, gzip, hashlib, hmac, os, secrets, sys
RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
COMUN = os.path.join(RAIZ, 'datos', 'cristina', 'privado', 'llave_pagina.txt')
SALT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'puerta_sal.txt'); VUELTAS = 3000000   # la sal es pública: va dentro de la puerta

PUERTA = r"""<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Página privada</title><meta name="robots" content="noindex,nofollow"><meta name="referrer" content="no-referrer"><meta name="color-scheme" content="light dark">
<style>*{box-sizing:border-box}body{margin:0;min-height:100vh;min-height:100dvh;display:grid;place-items:center;padding:20px;background:#eef2f7;color:#14233b;font:17px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif}
main{width:100%;max-width:380px;padding:28px 22px;border-radius:22px;background:#fff;box-shadow:0 6px 30px rgba(11,44,88,.13);text-align:center}.i{font-size:44px;line-height:1}h1{margin:12px 0 6px;font-size:1.4rem}p{margin:0 0 16px}
input,button{width:100%;min-height:52px;border-radius:14px;font:inherit}input{margin:0 0 10px;padding:0 16px;border:2px solid #b9c5d6;background:#fff;color:inherit;font-size:1.1rem;text-align:center}input:focus-visible,button:focus-visible{outline:3px solid #f2b705;outline-offset:2px}
button{border:0;background:#0b2c58;color:#fff;font-weight:700;cursor:pointer}button:disabled{opacity:.65}.m{min-height:1.5em;margin:12px 0 0;color:#b3261e;font-weight:600}small{display:block;margin-top:8px;color:#4a5b73}.s{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}[hidden]{display:none}
@media(prefers-color-scheme:dark){body{background:#0b1117;color:#e8eef6}main{background:#141c25;box-shadow:none}input{background:#0b1117;border-color:#4a5b73}button{background:#2f6fbf}.m{color:#ff9d94}small{color:#a9b8cb}}</style></head>
<body><main><div class="i" aria-hidden="true">🔒</div><h1 id="t">Abriendo…</h1><div id="z" hidden><p>Escribe el código para entrar.</p><form id="f"><label class="s" for="c">Código</label><input id="c" type="password" autocomplete="current-password" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Código" required><button>Entrar</button></form>
<small>Se pide cada vez que abres la página. Las mayúsculas y los signos cuentan.</small></div><p class="m" id="m" role="status"></p><button id="r" hidden>Probar otra vez</button></main><noscript>Hace falta JavaScript.</noscript>
<script>(function(){'use strict';
var K='puerta',V='%VERSION%',$=function(i){return document.getElementById(i)},S=crypto&&crypto.subtle;
function lee(k){try{return sessionStorage.getItem(k)}catch(e){return null}}function pon(k,v){try{sessionStorage.setItem(k,v)}catch(e){}}function borra(){try{sessionStorage.removeItem(K);localStorage.removeItem('cr-estudio-llave-p')}catch(e){}}
function u8(b){return Uint8Array.from(atob(b),function(c){return c.charCodeAt(0)})}function b64(a){return btoa(String.fromCharCode.apply(null,new Uint8Array(a)))}
function pide(u,o){return fetch(u,o).then(function(r){if(!r.ok)throw Error('red');return r},function(){throw Error('red')})}
function abre(ll){return Promise.all([S.importKey('raw',u8(ll),'AES-GCM',false,['decrypt']),pide('pagina.bin?v='+V).then(function(r){return r.arrayBuffer()})]).then(function(a){return S.decrypt({name:'AES-GCM',iv:a[1].slice(0,12)},a[0],a[1].slice(12)).catch(function(){throw Error('clave')})})
.then(function(x){return new Response(new Blob([x]).stream().pipeThrough(new DecompressionStream('gzip'))).text()})}
function pinta(h){pon(K+'-t',Date.now());document.open();document.write(h+'<script>(function(){function v(){if(!document.hidden)try{sessionStorage.setItem("puerta-t",Date.now())}catch(e){}}setInterval(v,5000);document.addEventListener("visibilitychange",v)})()<\/script>');document.close()}
function puerta(m){$('t').textContent='Página privada';$('z').hidden=false;$('r').hidden=true;$('m').textContent=m||'';$('c').focus()}
function falla(){$('t').textContent='Sin conexión';$('z').hidden=true;$('r').hidden=false;$('m').textContent='No se ha podido cargar la página.'}
function entra(c){return S.importKey('raw',new TextEncoder().encode(c),'PBKDF2',false,['deriveBits']).then(function(k){return S.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:u8('%SAL%'),iterations:%VUELTAS%},k,256)})
.then(function(b){var p=b64(b);return abre(p).then(function(h){pon(K,p);return h})})}
function va(){var ll=lee(K),d=Date.now()-lee(K+'-t');if(!(d>=0&&d<3e5)){borra();ll=null}$('t').textContent='Abriendo…';$('r').hidden=true;$('m').textContent='';if(!ll)return puerta();abre(ll).then(pinta,function(e){if(e.message==='red')falla();else{borra();puerta('El código ha cambiado. Escríbelo otra vez.')}})}
if(!S||!window.DecompressionStream){$('t').textContent='Navegador antiguo';$('m').textContent='Actualiza el móvil o prueba con otro navegador.';return}
$('r').onclick=va;$('f').onsubmit=function(e){e.preventDefault();var c=$('c').value.trim().replace(/[‐-―−]/g,'-'),b=e.target.querySelector('button');if(!c)return;b.disabled=true;b.textContent='Comprobando…';$('m').textContent='';
setTimeout(function(){entra(c).then(pinta,function(x){b.disabled=false;b.textContent='Entrar';$('m').textContent=x.message==='red'?'No hay conexión. Prueba otra vez.':'Ese código no es. Míralo y prueba otra vez.'})},30)};va()})()</script></body></html>
"""


def llave():
    vieja = open(COMUN).read().strip() if os.path.exists(COMUN) else ''
    taller = os.path.expanduser('~/Library/Mobile Documents/com~apple~CloudDocs/Estudio Cristina/5 Taller de Claude (no tocar)/plan/clave_pagina.txt')
    if os.path.exists(taller):
        if not os.path.exists(SALT): open(SALT, 'w').write(base64.b64encode(secrets.token_bytes(16)).decode() + '\n')
        k = base64.b64encode(hashlib.pbkdf2_hmac('sha256', open(taller).read().strip().encode(), base64.b64decode(open(SALT).read()), VUELTAS, 32)).decode()
        if k != vieja and os.path.isdir(os.path.dirname(COMUN)):
            with open(os.open(COMUN, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600), 'w') as f: f.write(k + '\n')
        return base64.b64decode(k)
    return base64.b64decode(vieja) if vieja else None


def cierra(pagina, carpeta):
    """publica en la carpeta solo la puerta y el archivo cifrado"""
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
    k = llave()
    if not k: print('ERROR: no encuentro la llave de la página (datos/cristina/privado/llave_pagina.txt). No se publica sin cifrar.'); sys.exit(1)
    x = gzip.compress(pagina.encode('utf-8'), 9, mtime=0); n = hmac.new(k, b'pagina.bin\0' + x, hashlib.sha256).digest()[:12]; y = n + AESGCM(k).encrypt(n, x, None)   # misma página, mismo archivo
    with open(os.path.join(carpeta, 'pagina.bin'), 'wb') as f: f.write(y)
    with open(os.path.join(carpeta, 'index.html'), 'w', encoding='utf-8') as f: f.write(PUERTA.replace('%VERSION%', hashlib.sha256(y).hexdigest()[:10]).replace('%SAL%', open(SALT).read().strip()).replace('%VUELTAS%', str(VUELTAS)))
    assert abre(carpeta) == pagina
    return len(y)


def abre(carpeta):
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
    y = open(os.path.join(carpeta, 'pagina.bin'), 'rb').read()
    return gzip.decompress(AESGCM(llave()).decrypt(y[:12], y[12:], None)).decode('utf-8')


if __name__ == '__main__':
    if len(sys.argv) != 3: print(__doc__); sys.exit(2)
    if sys.argv[1] == '--abre': sys.stdout.buffer.write(abre(sys.argv[2]).encode('utf-8'))
    else: print('cifrada: %s/pagina.bin · %.1f KB' % (os.path.relpath(sys.argv[2], RAIZ), cierra(open(sys.argv[1], encoding='utf-8', newline='').read(), sys.argv[2]) / 1024))
