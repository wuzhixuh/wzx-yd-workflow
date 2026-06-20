# 修复页面切换白屏 / 缺少过渡动画

## Context
用户反馈：在底部 Tab 或分类管理页面之间跳转时，会出现一段明显的"白屏"，没有任何 loading 或过渡动画。
经探查（见 `src/app/App.tsx:471-482`），所有页面都是 **eager import**，所以白屏并非来自代码分割 / 网络加载，而是来自以下三点叠加：

1. `AnimatePresence mode="wait"` —— 旧页面 exit 动画（120ms，opacity→0, y:-6）必须播完之后，新页面 enter 动画（120ms）才会开始。两段动画之间的 ~120ms 窗口里，容器只剩底色 `bg-background`，视觉上就是"白屏一闪"。
2. 容器 `div.bg-background` 在过渡期间没有任何占位/骨架，缺少视觉连续性。
3. 路由切换时若新页面首次 mount 进行同步计算（context selector、长列表渲染等），会进一步拉长这段空白。

目标：让页面切换看起来"无缝"，并在偶发的慢加载场景下提供清晰的 loading 反馈。

## 方案

### 1. 改造 AppShell 中的路由过渡（`src/app/App.tsx:469-483`）

- 将 `<AnimatePresence mode="wait">` 改为 `mode="popLayout"`，让新旧页面在交叉淡入淡出时同时存在，消除中间的空白帧。
- 把 `motion.div` 改为 **绝对定位铺满容器** (`absolute inset-0`)，并在外层包一层 `relative`，以便两个页面短暂共存时不互相挤压布局。
- 缩短 / 调整时长：`enter` 用 `duration: 0.18, ease: "easeOut"`，`exit` 用 `duration: 0.14, ease: "easeIn"`；y 位移从 6 缩到 4，更克制。
- 给 `motion.div` 加 `style={{ willChange: "opacity, transform" }}` 提升合成层稳定性。

### 2. 增加全局顶部进度条（轻量、无需新依赖）

在 `AppShell` 内新增一个 `RouteProgressBar` 组件（写在 `src/app/components/route-progress.tsx`）：
- 监听 `useNavigation()`（React Router v7 提供）的 `state`，当 `state !== "idle"` 时显示一条 2px 高、青绿色渐变的顶部进度条，并用 Motion 做宽度 0→90% 的进入与 100% fade-out 收尾。
- 即使当前所有路由是同步的，这一组件也为未来 lazy / loader 场景预留。

### 3. 增加 Suspense 兜底骨架（为可选的代码分割与异步 loader 做准备）

- 在 `AppShell` 的 `<Outlet />` 外层包一层 `<Suspense fallback={<PageSkeleton />}>`。
- 复用现有 `src/app/components/ui/skeleton.tsx`，在 `src/app/components/page-skeleton.tsx` 新建一个与"卡片列表"主结构匹配的骨架（顶部标题条 + 3-4 个圆角卡片占位），保证 fallback 颜色用 `bg-card/60 backdrop-blur`，与深色科技风一致，不再出现纯白。

### 4. 消除容器纯白底色

`src/app/App.tsx:470` 处 `div.bg-background` 和 `motion.div` 各设置一次 `bg-background`，过渡瞬间露出的就是这个底色。在过渡期间把容器底色改为更贴合深色 mesh 的 `bg-transparent`（外层 section 已经有渐变背景），仅 `motion.div` 自身保留 `bg-background`，这样即便瞬间露白也不会出现刺眼对比。

## 涉及文件

- `src/app/App.tsx` —— 调整 `AppShell` 内 `AnimatePresence` 配置、包 Suspense、挂载 `RouteProgressBar`。
- `src/app/components/route-progress.tsx` —— **新建**，顶部进度条。
- `src/app/components/page-skeleton.tsx` —— **新建**，Suspense fallback。
- （可选，后续）将 5 个分类页改成 `React.lazy()` 以获得真正的代码分割收益；本次方案不强制，因为根因不在加载耗时。

## 验证

1. 在预览中依次点击底部 5 个 Tab，确认相邻切换时画面不再出现白色断层、过渡顺滑。
2. 进入"管理 → 分类管理 → 屏幕 → 子分类 → 数据页"逐层下钻，再逐层返回，确认每一跳都有淡入淡出且没有空白帧。
3. 临时把某个页面组件改成在 mount 时 `await new Promise(r=>setTimeout(r,800))`（或临时改成 `React.lazy`），确认 `PageSkeleton` 与顶部 `RouteProgressBar` 正确显示。
4. 用 Chrome DevTools Performance 录制一次 Tab 切换，确认无 long task > 100ms，过渡帧率稳定 60fps。
