// 개발용 서버: node dev.js → http://localhost:5173
// 폴더 안 파일이 바뀌면 열려 있는 브라우저가 저절로 새로고침돼요.
// 페이지는 하던 놀이(자동 소리·목소리 놀이)를 기억해 두었다가 이어서 해요.
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = __dirname, PORT = +process.env.PORT || 5173;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.mp3': 'audio/mpeg', '.png': 'image/png', '.svg': 'image/svg+xml' };
const CLIENT = `<script>(()=>{let up=false;const es=new EventSource('/__reload');
es.addEventListener('reload',()=>location.reload());
es.onopen=()=>{if(up)location.reload();up=true};})()</script>`;
const clients = new Set();

http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  if (url === '/__reload') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
    res.write(': hi\n\n'); clients.add(res); req.on('close', () => clients.delete(res)); return;
  }
  const file = path.join(ROOT, url === '/' ? 'index.html' : url);
  if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404); return res.end('not found'); }
    const ext = path.extname(file);
    res.writeHead(200, { 'Content-Type': TYPES[ext] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(ext === '.html' ? buf.toString('utf8').replace('</body>', CLIENT + '</body>') : buf);
  });
}).listen(PORT, () => console.log(`http://localhost:${PORT} 에서 열려 있어요. 파일을 고치면 자동으로 새로고침돼요.`));

let t;
fs.watch(ROOT, { recursive: true }, (ev, name) => {
  if (!name || name.startsWith('.git') || name === 'dev.js') return;
  clearTimeout(t);
  t = setTimeout(() => { console.log('바뀜:', name, '→ 새로고침'); for (const c of clients) c.write('event: reload\ndata: 1\n\n'); }, 150);
});
