const http = require('http');
const httpProxy = require('http-proxy');
const url = require('url');

// Конфигурация
const PORT = process.env.PORT || 3000;
const AUTH_USER = process.env.PROXY_USER || 'user';
const AUTH_PASS = process.env.PROXY_PASS || 'password';

// Создаём прокси
const proxy = httpProxy.createProxyServer({
  changeOrigin: true,
  secure: false,
  followRedirects: true,
  preserveHeaderKeyCase: true
});

// Обработка ошибок прокси
proxy.on('error', (err, req, res) => {
  console.error('Proxy error:', err.message);
  if (res && !res.headersSent) {
    res.writeHead(502, { 'Content-Type': 'text/plain' });
    res.end('Bad Gateway: ' + err.message);
  }
});

// Функция проверки авторизации
function checkAuth(req) {
  const auth = req.headers['proxy-authorization'] || req.headers['authorization'];
  if (!auth) return false;
  
  const parts = auth.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Basic') return false;
  
  const decoded = Buffer.from(parts[1], 'base64').toString();
  const [user, pass] = decoded.split(':');
  
  return user === AUTH_USER && pass === AUTH_PASS;
}

// Создаём сервер
const server = http.createServer((req, res) => {
  const parsedUrl = url.parse(req.url, true);
  
  // Пинг-эндпоинт для предотвращения сна (cron-job)
  if (parsedUrl.pathname === '/ping') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'alive', timestamp: new Date().toISOString() }));
    console.log('Ping received at', new Date().toISOString());
    return;
  }
  
  // Проверка авторизации
  if (!checkAuth(req)) {
    res.writeHead(407, { 
      'Content-Type': 'text/plain',
      'Proxy-Authenticate': 'Basic realm="Proxy"'
    });
    res.end('Proxy Authentication Required');
    console.log('Auth failed from', req.socket.remoteAddress);
    return;
  }
  
  // Логирование
  console.log(`${req.method} ${req.url} - ${req.socket.remoteAddress} - ${new Date().toISOString()}`);
  
  // Обработка CONNECT (HTTPS)
  if (req.method === 'CONNECT') {
    const target = parsedUrl.pathname ? parsedUrl.pathname.substring(1) : req.url;
    const [host, port] = target.split(':');
    
    req.pipe(require('net').connect(parseInt(port) || 443, host, () => {
      res.writeHead(200, { 'Connection': 'keep-alive' });
      socket.pipe(res);
      res.pipe(socket);
    }));
    return;
  }
  
  // Обычный HTTP прокси
  const target = req.url;
  
  // Удаляем заголовки, которые могут мешать
  delete req.headers['proxy-connection'];
  
  proxy.web(req, res, { target });
});

// Обработка CONNECT запросов
server.on('connect', (req, socket, head) => {
  if (!checkAuth(req)) {
    socket.write('HTTP/1.1 407 Proxy Authentication Required\r\n');
    socket.write('Proxy-Authenticate: Basic realm="Proxy"\r\n');
    socket.write('\r\n');
    socket.end();
    return;
  }
  
  const [host, port] = req.url.split(':');
  console.log(`CONNECT ${host}:${port}`);
  
  const net = require('net');
  const targetSocket = net.connect(parseInt(port) || 443, host, () => {
    socket.write('HTTP/1.1 200 Connection established\r\n\r\n');
    targetSocket.write(head);
    targetSocket.pipe(socket);
    socket.pipe(targetSocket);
  });
  
  targetSocket.on('error', (err) => {
    console.error('Target socket error:', err.message);
    socket.end();
  });
});

server.listen(PORT, () => {
  console.log(`Proxy server running on port ${PORT}`);
  console.log(`Auth: ${AUTH_USER}:${AUTH_PASS}`);
});
