# 自动化测试流程说明

## 1. 测试目标

本流程用于验证手机配件库存管理系统在提交、发布或部署前是否满足基本质量要求。当前测试覆盖四类能力：前端构建、后端构建、API smoke test、Docker 配置验证和 Backstop UI 视觉回归。

## 2. 测试环境

- Node.js：建议使用 Node 20 LTS 或 Node 22 LTS。
- npm：使用项目 lockfile 对应版本。
- Docker Desktop：用于 Docker Compose 配置和容器部署验证。
- BackstopJS：用于移动端 UI 视觉回归测试。

注意：当前本机 Node v26 对 BackstopJS 的 yargs 依赖存在 ESM/CJS 兼容问题，建议切换 Node 22 后执行 Backstop。

## 3. 前端构建测试

目的：验证 React、Tailwind、Vite 生产构建是否成功。

```bash
npm run build
```

通过标准：

- 命令退出码为 `0`。
- `dist/index.html` 和静态资源生成成功。
- Vite chunk size warning 可以记录为警告，不作为阻塞失败。

## 4. 后端构建测试

目的：验证 Express + Prisma + TypeScript 是否能完成类型编译。

```bash
cd server
npm run build
```

通过标准：

- 命令退出码为 `0`。
- `server/dist/src/index.js` 生成成功。

## 5. API Smoke Test

目的：验证后端服务和核心 API 是否可用。

启动后端：

```bash
cd server
npm run dev
```

在另一个终端执行：

```bash
curl -s http://127.0.0.1:4000/api/health
curl -s http://127.0.0.1:4000/api/categories
curl -s http://127.0.0.1:4000/api/skus
curl -s http://127.0.0.1:4000/api/dashboard/summary
```

通过标准：

- `/api/health` 返回 `ok: true`。
- `/api/categories` 返回分类数组。
- `/api/skus` 返回 SKU 数组。
- `/api/dashboard/summary` 返回统计对象。

## 6. Docker 配置测试

目的：验证 Docker Compose 文件语法、服务依赖、端口和环境变量是否有效。

```bash
docker compose config --quiet
```

通过标准：

- 命令退出码为 `0`。

完整本机部署验证：

```bash
docker compose up --build
```

部署后验证：

```bash
curl -s -I http://127.0.0.1:8080
curl -s http://127.0.0.1:8080/api/health
curl -s http://127.0.0.1:4000/api/dashboard/summary
docker compose ps
```

通过标准：

- 前端 `8080` 返回 `200 OK`。
- `/api/health` 可通过前端 Nginx 代理访问。
- 后端容器状态为 `healthy`。

停止 Docker：

```bash
docker compose down
```

## 7. Backstop UI 视觉回归测试

目的：验证关键移动端页面没有发生非预期视觉变化。

Backstop 当前覆盖页面：

- `home-overview`：首页库存总览。
- `manage-products`：商品管理。
- `manage-categories`：分类管理。

启动前端测试服务：

```bash
npx vite --host 127.0.0.1 --port 4173
```

生成视觉基准：

```bash
npm run backstop:reference
```

执行视觉对比：

```bash
npm run backstop:test
```

通过标准：

- 所有 scenario 通过。
- mismatch 低于 `0.1`。
- 报告生成到 `work/backstop_data/ci_report/xunit.xml`。

若当前机器使用 Node 26 且出现 `require is not defined in ES module scope`，请切换 Node 22 后重试。

## 8. 推荐执行顺序

```bash
npm run build
cd server
npm run build
cd ..
docker compose config --quiet
cd server
npm run dev
```

后端启动后执行 API smoke test。完成后停止后端，再启动 Vite `4173` 服务执行 Backstop。

## 9. 测试报告产物

手工或自动化执行后，更新：

```text
docs/TEST_REPORT.md
```

报告应包含：

- 测试日期和环境。
- 执行命令。
- 通过项。
- 失败项。
- 阻塞原因。
- 修复建议。
- 下一轮测试计划。
