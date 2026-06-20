# 手机配件库存管理系统 PRD

## 1. 项目概述

手机配件库存管理系统用于管理维修门店或配件仓库的手机配件分类、SKU、价格、库存数量和出入库流水。项目当前采用 React + Tailwind CSS 实现移动端管理界面，后端采用 Express + Prisma + SQLite，支持本地开发和 Docker 本机部署。

## 2. 项目目标

- 建立手机配件的统一分类和 SKU 管理能力。
- 支持配件入库、出库、库存调整和流水追踪。
- 首页提供库存总览、低库存预警和最近操作记录。
- 商品管理页支持真实数据库 SKU 的新增、编辑、删除和库存查看。
- 分类管理页支持报价分类维护，为后续型号、部件、报价扩展打基础。
- 提供可复现的自动化测试流程，覆盖构建、API、Docker 配置和 UI 视觉回归。

## 3. 用户角色

- 店主/管理员：维护商品分类、配件 SKU、库存和价格。
- 仓库/门店操作员：执行入库、出库、盘点和查询。
- 开发/测试人员：运行自动化测试、查看测试报告、验证部署质量。

## 4. 核心功能范围

### 4.1 库存总览

- 展示 SKU 总数、库存总量、低库存数量。
- 展示今日入库、出库、调整操作统计。
- 展示低库存预警列表。
- 展示最近出入库流水。

### 4.2 商品管理

- 查询真实 SKU 列表。
- 新增 SKU，并写入分类、名称、型号、部件、价格和初始库存。
- 编辑 SKU 的名称、型号、部件、价格和库存。
- 删除 SKU，并级联清理价格、库存和流水。
- 后端不可用时保留设计稿示例数据作为 UI fallback。

### 4.3 扫码/库存操作

- 选择 SKU 后执行入库。
- 选择 SKU 后执行出库。
- 校验数量必须为正整数。
- 出库后库存不能为负数。
- 操作成功后生成库存流水。

### 4.4 分类管理

- 读取后端分类列表。
- 新增、重命名、删除、排序分类。
- 保护系统预置分类，避免误删基础报价目录。

### 4.5 后端 API

- `GET /api/health`
- `GET /api/categories`
- `POST /api/categories`
- `PATCH /api/categories/:id`
- `PATCH /api/categories/-/reorder`
- `DELETE /api/categories/:id`
- `GET /api/skus`
- `POST /api/skus`
- `PATCH /api/skus/:id`
- `DELETE /api/skus/:id`
- `POST /api/inventory/in`
- `POST /api/inventory/out`
- `POST /api/inventory/adjust`
- `GET /api/inventory/movements`
- `GET /api/dashboard/summary`
- `GET /api/dashboard/low-stock`

## 5. 非功能需求

- 可维护性：前端使用组件化结构和 Tailwind 实用类，后端按 route 拆分模块。
- 可部署性：支持 Docker Compose 本机部署。
- 数据持久化：SQLite 数据文件通过 Docker volume/bind mount 保留。
- 可测试性：提供构建测试、API 测试、Docker 配置测试、Backstop 视觉回归测试流程。
- 可学习性：文档应解释命令用途和失败排查方式。

## 6. 验收标准

- 前端 `npm run build` 成功。
- 后端 `npm run build` 成功。
- `docker compose config --quiet` 成功。
- 后端健康检查返回 `{ "ok": true }`。
- 分类、SKU、Dashboard API 返回可解析 JSON。
- Backstop 在兼容 Node 版本下可生成 reference 和 test 报告。
- 测试报告记录通过项、失败项、阻塞原因和下一步修复建议。

## 7. 后续阶段建议

- 第五阶段：引入 PostgreSQL 容器，替换 SQLite。
- 第六阶段：补充 Playwright E2E 测试，覆盖新增 SKU、入库、出库完整用户路径。
- 第七阶段：接入 CI，例如 GitHub Actions 自动执行构建、API smoke test 和 Backstop。
- 第八阶段：部署到 EC2/VPS，并配置域名、HTTPS、备份和日志。
