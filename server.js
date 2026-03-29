const http = require('http');
const fs = require('fs');
const path = require('path');
const { randomUUID } = require('crypto');

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0';
const DATA_FILE = path.join(__dirname, 'data', 'posts.json');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
};

const defaultPosts = [
  {
    id: randomUUID(),
    title: '高数复习组队',
    category: '学习',
    content: '周二晚图书馆 3 楼，想一起刷题的同学评论。',
    likes: 2,
    createdAt: new Date().toISOString(),
  },
  {
    id: randomUUID(),
    title: '求购二手自行车',
    category: '二手闲置',
    content: '预算 300-500，女生骑，车况正常即可。',
    likes: 1,
    createdAt: new Date().toISOString(),
  },
];

function ensureDataFile() {
  const dir = path.dirname(DATA_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(defaultPosts, null, 2));
  }
}

function readPosts() {
  ensureDataFile();
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : defaultPosts;
  } catch {
    return defaultPosts;
  }
}

function writePosts(posts) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(posts, null, 2));
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
      if (data.length > 1e6) {
        reject(new Error('请求体过大'));
      }
    });
    req.on('end', () => {
      if (!data) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(data));
      } catch {
        reject(new Error('JSON 格式错误'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
  });
  res.end(JSON.stringify(payload));
}

function serveStatic(res, pathname) {
  const safePath = pathname === '/' ? '/index.html' : pathname;
  const filePath = path.join(__dirname, safePath);

  if (!filePath.startsWith(__dirname)) {
    sendJson(res, 403, { message: '禁止访问' });
    return;
  }

  fs.readFile(filePath, (err, content) => {
    if (err) {
      sendJson(res, 404, { message: '资源不存在' });
      return;
    }
    const ext = path.extname(filePath);
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
    });
    res.end(content);
  });
}

const server = http.createServer(async (req, res) => {
  const hostHeader = req.headers.host || `localhost:${PORT}`;
  const url = new URL(req.url || '/', `http://${hostHeader}`);

  if (url.pathname === '/health') {
    sendJson(res, 200, { status: 'ok' });
    return;
  }

  if (url.pathname === '/api/posts' && req.method === 'GET') {
    const posts = readPosts().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    sendJson(res, 200, posts);
    return;
  }

  if (url.pathname === '/api/posts' && req.method === 'POST') {
    try {
      const body = await parseBody(req);
      const title = String(body.title || '').trim();
      const category = String(body.category || '').trim();
      const content = String(body.content || '').trim();

      if (!title || !category || !content) {
        sendJson(res, 400, { message: '标题、分类、内容均不能为空' });
        return;
      }

      const posts = readPosts();
      const newPost = {
        id: randomUUID(),
        title,
        category,
        content,
        likes: 0,
        createdAt: new Date().toISOString(),
      };
      posts.push(newPost);
      writePosts(posts);
      sendJson(res, 201, newPost);
      return;
    } catch (error) {
      sendJson(res, 400, { message: error.message || '请求错误' });
      return;
    }
  }

  if (url.pathname.startsWith('/api/posts/') && url.pathname.endsWith('/like') && req.method === 'POST') {
    const postId = url.pathname.split('/')[3];
    const posts = readPosts();
    const index = posts.findIndex((post) => post.id === postId);

    if (index === -1) {
      sendJson(res, 404, { message: '帖子不存在' });
      return;
    }

    posts[index].likes += 1;
    writePosts(posts);
    sendJson(res, 200, posts[index]);
    return;
  }

  serveStatic(res, url.pathname);
});

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`端口 ${PORT} 已被占用，请改用: PORT=3001 node server.js`);
    process.exit(1);
  }
  console.error('服务启动失败:', error);
  process.exit(1);
});

server.listen(PORT, HOST, () => {
  console.log(`校园论坛服务已启动: http://localhost:${PORT}`);
  console.log(`监听地址: http://${HOST}:${PORT}`);
  console.log('健康检查: /health');
});
