# 校园论坛（前后端版）

这是一个包含前端和后端的校园论坛示例，支持：

- 发布帖子（标题 / 分类 / 内容）
- 按分类筛选
- 点赞
- 服务端 JSON 文件持久化（`data/posts.json`）

## 技术栈

- 前端：HTML + CSS + 原生 JavaScript
- 后端：Node.js 原生 `http` 模块（无第三方依赖）

## 运行方式

1. 启动服务：

```bash
node server.js
```

2. 浏览器访问：

```text
http://localhost:3000
```

## 连接问题排查（localhost 拒绝连接）

1. 确认服务是否启动成功，终端应出现：`校园论坛服务已启动`。
2. 访问健康检查地址：`http://localhost:3000/health`。
3. 若端口被占用，改用：

```bash
PORT=3001 node server.js
```

然后访问 `http://localhost:3001`。

## API

- `GET /api/posts`：获取帖子列表
- `POST /api/posts`：创建帖子
- `POST /api/posts/:id/like`：给帖子点赞
- `GET /health`：服务健康检查
