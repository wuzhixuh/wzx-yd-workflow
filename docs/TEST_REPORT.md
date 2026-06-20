# 自动化测试报告

## 1. 基本信息

- 项目名称：手机配件库存管理系统
- 测试日期：2026-06-20
- 测试类型：构建验证、API smoke test、Docker 配置验证、Backstop UI 视觉回归
- 测试环境：macOS 本机开发环境
- Node.js：v26.3.0
- npm：11.16.0

## 2. 测试结论

本轮自动化测试核心功能链路通过：前端构建通过、后端构建通过、Docker Compose 配置通过、后端核心 API 可访问。Backstop UI 视觉回归未完成，阻塞原因是当前 Node v26 与 BackstopJS/yargs 的 ESM/CJS 兼容问题，不是页面渲染或业务逻辑失败。

总体状态：部分通过，Backstop 需切换 Node 20/22 后复测。

## 3. 测试结果汇总

| 测试项 | 命令/接口 | 结果 | 备注 |
| --- | --- | --- | --- |
| 前端生产构建 | `npm run build` | 通过 | Vite 构建成功，存在 chunk size warning |
| 后端 TypeScript 构建 | `cd server && npm run build` | 通过 | `tsc -p tsconfig.json` 成功 |
| Docker Compose 配置 | `docker compose config --quiet` | 通过 | 配置语法有效 |
| 后端健康检查 | `GET /api/health` | 通过 | 返回 `ok: true` |
| 分类接口 | `GET /api/categories` | 通过 | 返回 5 个预置分类 |
| SKU 接口 | `GET /api/skus` | 通过 | 返回 1 个测试 SKU |
| Dashboard 汇总 | `GET /api/dashboard/summary` | 通过 | 返回 `skuCount: 1`、`totalQuantity: 6` |
| Backstop reference | `npm run backstop:reference` | 阻塞 | Node v26 下 yargs 抛出 ESM/CJS 错误 |

## 4. 执行详情

### 4.1 前端构建

执行命令：

```bash
npm run build
```

结果：

- Vite 构建完成。
- 输出 `dist/index.html`、CSS 和 JS 资源。
- 构建耗时约 1.50s。
- 警告：部分 chunk 超过 500 kB，建议后续考虑路由级 code splitting。

结论：通过。

### 4.2 后端构建

执行命令：

```bash
cd server
npm run build
```

结果：

- TypeScript 编译成功。
- 入口文件为 `server/dist/src/index.js`。

结论：通过。

### 4.3 Docker 配置验证

执行命令：

```bash
docker compose config --quiet
```

结果：

- Compose 配置有效。
- 无语法错误。

结论：通过。

### 4.4 API Smoke Test

启动后端：

```bash
cd server
npm run dev
```

服务监听：

```text
http://127.0.0.1:4000
```

接口结果：

```text
GET /api/health -> {"ok":true,"service":"phone-accessories-inventory-server"}
GET /api/categories -> 返回 5 个预置分类
GET /api/skus -> 返回 1 个 SKU，库存 quantity 为 6
GET /api/dashboard/summary -> {"skuCount":1,"totalQuantity":6,"lowStockCount":1,"today":{}}
```

结论：通过。

### 4.5 Backstop UI 视觉回归

启动前端测试服务：

```bash
npx vite --host 127.0.0.1 --port 4173
```

执行命令：

```bash
npm run backstop:reference
```

失败信息摘要：

```text
ReferenceError: require is not defined in ES module scope
node_modules/yargs/yargs
Node.js v26.3.0
```

分析：

- `backstop.config.cjs` 已存在，并配置了 3 个场景。
- `work/backstop_data` 下已有历史 reference、test bitmap 和 `ci_report/xunit.xml`。
- 本轮失败发生在 Backstop CLI 依赖加载阶段，尚未进入页面截图阶段。
- 根因是当前 Node v26 与 BackstopJS/yargs 依赖兼容性问题。

结论：阻塞，需切换 Node 20/22 后复测。

## 5. 风险与问题

- 当前 Node v26 不适合运行 BackstopJS，建议项目测试环境固定为 Node 22 LTS。
- 前端 JS bundle 较大，后续上线前建议按路由拆包。
- 当前缺少 Playwright E2E 测试，尚未自动验证“新增 SKU -> 入库 -> 出库 -> 首页统计更新”的完整用户路径。
- 当前 API smoke test 以 curl 手工命令执行，后续应脚本化。

## 6. 修复建议

### 6.1 Backstop 修复

推荐使用 Node 22：

```bash
nvm install 22
nvm use 22
npm install
npm run backstop:reference
npm run backstop:test
```

如果不想切换本机 Node，可考虑把 Backstop 放进 Docker 容器中执行，保证测试环境一致。

### 6.2 自动化增强

- 增加 `scripts/smoke-api.sh`，自动启动后端并验证核心 API。
- 增加 Playwright E2E，覆盖真实业务操作。
- 在 CI 中执行 `npm run build`、`server/npm run build`、`docker compose config --quiet` 和 Backstop。

## 7. 本轮最终状态

可以进入下一步，但 Backstop 视觉回归需要在 Node 22 环境下补跑。

通过项：

- 前端构建
- 后端构建
- Docker Compose 配置
- 后端 API smoke test

阻塞项：

- Backstop reference/test

下一步建议：切换 Node 22 后重新执行 Backstop，并将新生成的 `work/backstop_data/ci_report/xunit.xml` 作为 UI 测试报告附件。
