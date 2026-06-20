# Plan: 所有页面路由化

## Context
当前 App 使用 `useState(activeTab)` 在 5 个标签页之间切换，只有 `/` 和 `/categories/:slug` 是真实 URL 路由。其余 4 个标签页（商品、扫码、统计、记录）没有独立 URL，无法直接跳转、无法浏览器前进/后退。目标是把所有页面改为真实 URL 路由，底部导航栏改为 `navigate()` 跳转。

## 目标路由表

| 路由 | 页面 | 组件 |
|---|---|---|
| `/` | 库存总览 | HomeTab |
| `/manage` | 配件列表 | ManageTab（无 slug） |
| `/manage/categories/:slug` | 分类子页面 | ManageTab（有 slug） |
| `/scan` | 扫码操作 | ScanTab |
| `/stats` | 数据统计 | StatsTab |
| `/history` | 出入库记录 | HistoryTab |

> 注：将 `/categories/:slug` 迁移到 `/manage/categories/:slug`，语义更清晰；HomeTab 中分类列表跳转路径同步更新。

## 实现方案

### 1. 路由定义（`createBrowserRouter`）

```tsx
const router = createBrowserRouter([
  {
    Component: AppShell,  // 公共外壳（底部导航栏 + 手机框）
    children: [
      { index: true,            Component: HomeTab },
      { path: "manage",         Component: ManageTab },
      { path: "manage/categories/:slug", Component: CategoryPage },
      { path: "scan",           Component: ScanTab },
      { path: "stats",          Component: StatsTab },
      { path: "history",        Component: HistoryTab },
    ],
  },
]);
```

使用嵌套路由（nested routes）+ `<Outlet />`，AppShell 成为布局组件，各 Tab 渲染在 Outlet 位置。

### 2. AppShell 改造

- **移除** `useState(activeTab)` 和 `categorySlug` prop
- **移除** `switchTab()` 函数
- 用 `useLocation()` 判断当前路径，计算 `activeTab` 用于底部导航栏高亮
- 底部导航每个 tab 的 `onClick` 改为 `navigate(tabPath)`
- 渲染区从 `AnimatePresence + 条件渲染` 改为 `<Outlet />`

```tsx
function AppShell() {
  const navigate = useNavigate();
  const location = useLocation();

  const tabs = [
    { icon: Boxes,     label: "总览", path: "/" },
    { icon: ShoppingBag, label: "商品", path: "/manage" },
    { icon: QrCode,    label: "扫码", path: "/scan" },
    { icon: BarChart3, label: "统计", path: "/stats" },
    { icon: Archive,   label: "记录", path: "/history" },
  ];

  // 活跃 tab 判断
  const activeIndex = tabs.findIndex(t =>
    t.path === "/" ? location.pathname === "/" : location.pathname.startsWith(t.path)
  );

  return (
    <main ...>
      <section ...>
        {/* 顶部胶囊 */}
        <div .../>
        {/* 内容区 */}
        <div className="relative flex-1 overflow-hidden">
          <Outlet />   {/* ← 各页面渲染在此 */}
        </div>
        {/* 底部导航栏 */}
        <nav ...>
          {tabs.map((tab, i) => (
            <button key={i} onClick={() => navigate(tab.path)} ...>
              ...
            </button>
          ))}
        </nav>
      </section>
    </main>
  );
}
```

### 3. ManageTab 改造

- **移除** `categorySlug` prop 和 `findCategoryBySlug` 的内部调用
- 拆分为两个独立组件：
  - `ManageTab` — 商品列表主视图（`/manage`）
  - `CategoryPage` — 分类子页面（`/manage/categories/:slug`），用 `useParams()` 取 slug
- `CategoryPage` 的返回按钮改为 `navigate("/manage")`
- 页面内分类跳转改为 `navigate("/manage/categories/category-1")` 等

### 4. HomeTab 导航链接更新

- 分类列表 `onClick` 改为 `navigate(\`/manage/categories/${getCategorySlug(index)}\`)`
- 快捷操作中「分类管理」「商品管理」「出入库记录」「数据统计」等按钮添加真实 navigate 跳转

### 5. 页面动画

各页面用 `motion.div` 包裹入场/出场动画，与现在相同，通过 `key={location.pathname}` 驱动 AnimatePresence：

```tsx
<AnimatePresence mode="wait">
  <motion.div key={location.pathname} ...>
    <Outlet />
  </motion.div>
</AnimatePresence>
```

或在各 Tab 组件内部保持自己的 motion 动画（现在已有）。

## 需修改的文件

- `src/app/App.tsx` — 唯一修改文件，改动覆盖：
  1. `createBrowserRouter` 路由定义（嵌套结构）
  2. `AppShell` 组件（移除 activeTab state，改用 useLocation，加 Outlet）
  3. `ManageTab` 拆成 `ManageTab` + `CategoryPage`
  4. `HomeTab` 内导航 path 更新
  5. 快捷操作按钮添加 navigate

## 验证方式

1. 直接访问 `/scan`、`/stats`、`/history` 能正确渲染对应页面且底部 tab 高亮正确
2. `/manage` 显示配件列表；`/manage/categories/category-1` 显示子页面，返回键回到 `/manage`
3. 浏览器前进/后退按钮在各页面之间正常工作
4. HomeTab 分类列表点击跳转到 `/manage/categories/:slug`
5. 底部导航 5 个 tab 都能正确切换
