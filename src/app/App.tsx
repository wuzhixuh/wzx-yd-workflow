/* MARKER-MAKE-KIT-INVOKED */
import { useEffect, useState, type FormEvent } from "react";
import { createBrowserRouter, RouterProvider, Outlet, useNavigate, useLocation } from "react-router";
import { motion, AnimatePresence } from "motion/react";
import {
  Archive, ArrowDownToLine, ArrowUpFromLine, BarChart3, Bell, Boxes,
  ChevronRight, ClipboardCheck, CloudUpload, DatabaseBackup,
  Layers3, PackagePlus, QrCode, Search, ShoppingBag, Smartphone,
  Sparkles, Plus, Filter, Flashlight, ArrowDownRight, ArrowUpRight,
  TrendingUp, Zap, Pencil, Trash2, Check, X,
} from "lucide-react";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";

import { AppDataProvider, useAppData } from "./context";

// ── Category pages ───────────────────────────────────────────────────────────
import { CategoryListPage } from "./components/category/CategoryListPage";
import { ApplePartsListPage, ApplePartsDetailPage } from "./components/category/ApplePartsPage";
import { ScreenListPage, ScreenSubCatPage, ScreenDataPage } from "./components/category/ScreenPage";
import { BatteryListPage, BatterySubCatPage, BatteryDataPage } from "./components/category/BatteryPage";
import { BackCoverBrandsPage, BackCoverModelsPage, BackCoverColorsPage } from "./components/category/BackCoverPage";
import { AllModelsListPage, AllModelsDetailPage } from "./components/category/AllModelsPage";

// ── API helpers ──────────────────────────────────────────────────────────────

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://127.0.0.1:4000";

interface DashboardSummary {
  skuCount: number;
  totalQuantity: number;
  lowStockCount: number;
  today?: Record<string, { count: number; quantity: number }>;
}

interface LowStockApiItem {
  id: string;
  quantity: number;
  lowStockThreshold: number;
  sku: {
    name: string;
    modelName: string | null;
    partName: string | null;
    category?: { name: string };
    node?: { name: string } | null;
  };
}

interface InventoryMovement {
  id: string;
  type: "IN" | "OUT" | "ADJUST" | string;
  quantity: number;
  beforeQuantity: number;
  afterQuantity: number;
  reason: string | null;
  createdAt: string;
  sku: {
    name: string;
    modelName?: string | null;
    partName?: string | null;
  };
}

interface InventorySku {
  id: string;
  categoryId: string;
  name: string;
  modelName: string | null;
  partName: string | null;
  inventory: {
    quantity: number;
    lowStockThreshold: number;
  } | null;
  price: {
    price: number | null;
  } | null;
}

async function apiJson<T>(path: string): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`);
  if (!response.ok) throw new Error(`API request failed: ${response.status}`);
  return response.json() as Promise<T>;
}

async function apiMutation<T>(path: string, body: unknown): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.message ?? data?.error ?? `API request failed: ${response.status}`);
  return data as T;
}

async function apiPatch<T>(path: string, body: unknown): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.message ?? data?.error ?? `API request failed: ${response.status}`);
  return data as T;
}

async function apiDelete(path: string): Promise<void> {
  const response = await fetch(`${API_BASE_URL}${path}`, { method: "DELETE" });
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new Error(data?.message ?? data?.error ?? `API request failed: ${response.status}`);
  }
}

function useInventoryDashboard() {
  const [summary, setSummary] = useState<DashboardSummary>({
    skuCount: 0,
    totalQuantity: 0,
    lowStockCount: 0,
    today: {},
  });
  const [lowStockItems, setLowStockItems] = useState<LowStockApiItem[]>([]);
  const [movements, setMovements] = useState<InventoryMovement[]>([]);
  const [isUsingApi, setIsUsingApi] = useState(false);

  useEffect(() => {
    let ignore = false;

    Promise.all([
      apiJson<{ data: DashboardSummary }>("/api/dashboard/summary"),
      apiJson<{ data: LowStockApiItem[] }>("/api/dashboard/low-stock"),
      apiJson<{ data: InventoryMovement[] }>("/api/inventory/movements"),
    ])
      .then(([summaryResult, lowStockResult, movementsResult]) => {
        if (ignore) return;
        setSummary(summaryResult.data);
        setLowStockItems(lowStockResult.data);
        setMovements(movementsResult.data);
        setIsUsingApi(true);
      })
      .catch(error => {
        console.warn("Failed to load inventory dashboard from API.", error);
        setIsUsingApi(false);
      });

    return () => {
      ignore = true;
    };
  }, []);

  return { summary, lowStockItems, movements, isUsingApi };
}

function useInventoryOperator() {
  const [skus, setSkus] = useState<InventorySku[]>([]);
  const [selectedSkuId, setSelectedSkuId] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let ignore = false;

    apiJson<{ data: InventorySku[] }>("/api/skus")
      .then(({ data }) => {
        if (ignore) return;
        setSkus(data);
        setSelectedSkuId(current => current || data[0]?.id || "");
      })
      .catch(error => {
        console.warn("Failed to load SKUs from API.", error);
        setMessage("请先启动后端服务，或先在数据库里创建 SKU");
      });

    return () => {
      ignore = true;
    };
  }, []);

  const selectedSku = skus.find(item => item.id === selectedSkuId);

  async function submit(type: "in" | "out") {
    const parsedQuantity = Number(quantity);
    if (!selectedSkuId) {
      setMessage("请先选择一个配件");
      return;
    }
    if (!Number.isInteger(parsedQuantity) || parsedQuantity <= 0) {
      setMessage("数量必须是大于 0 的整数");
      return;
    }

    setIsSubmitting(true);
    setMessage("");

    try {
      const { data } = await apiMutation<{ data: InventoryMovement }>(`/api/inventory/${type}`, {
        skuId: selectedSkuId,
        quantity: parsedQuantity,
        reason: type === "in" ? "前端入库操作" : "前端出库操作",
      });

      setSkus(current => current.map(item =>
        item.id === selectedSkuId
          ? { ...item, inventory: { lowStockThreshold: item.inventory?.lowStockThreshold ?? 10, quantity: data.afterQuantity } }
          : item
      ));
      setMessage(`${type === "in" ? "入库" : "出库"}成功：${data.beforeQuantity} -> ${data.afterQuantity}`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "库存操作失败");
    } finally {
      setIsSubmitting(false);
    }
  }

  return {
    skus,
    selectedSku,
    selectedSkuId,
    setSelectedSkuId,
    quantity,
    setQuantity,
    message,
    isSubmitting,
    submit,
  };
}

function useSkuCatalog() {
  const [skus, setSkus] = useState<InventorySku[]>([]);
  const [isUsingApi, setIsUsingApi] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let ignore = false;

    apiJson<{ data: InventorySku[] }>("/api/skus")
      .then(({ data }) => {
        if (ignore) return;
        setSkus(data);
        setIsUsingApi(true);
      })
      .catch(error => {
        console.warn("Failed to load SKU catalog from API.", error);
        setIsUsingApi(false);
        setMessage("后端未连接时会显示设计稿示例数据");
      });

    return () => {
      ignore = true;
    };
  }, []);

  async function createSku(input: {
    categoryId: string;
    name: string;
    modelName: string;
    partName: string;
    price: string;
    quantity: string;
  }) {
    const price = input.price.trim() === "" ? null : Number(input.price);
    const quantity = Number(input.quantity || 0);

    if (!input.categoryId) {
      setMessage("请先选择分类");
      return false;
    }
    if (!input.name.trim()) {
      setMessage("请填写配件名称");
      return false;
    }
    if (price !== null && (!Number.isFinite(price) || price < 0)) {
      setMessage("价格必须是大于等于 0 的数字");
      return false;
    }
    if (!Number.isInteger(quantity) || quantity < 0) {
      setMessage("库存必须是大于等于 0 的整数");
      return false;
    }

    setIsSubmitting(true);
    setMessage("");

    try {
      const { data } = await apiMutation<{ data: InventorySku }>("/api/skus", {
        categoryId: input.categoryId,
        name: input.name.trim(),
        modelName: input.modelName.trim() || null,
        partName: input.partName.trim() || null,
        price,
        quantity,
      });

      setSkus(current => [data, ...current]);
      setIsUsingApi(true);
      setMessage(`已新增：${data.name}`);
      return true;
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "新增配件失败");
      return false;
    } finally {
      setIsSubmitting(false);
    }
  }

  async function updateSku(id: string, input: {
    name: string;
    modelName: string;
    partName: string;
    price: string;
    quantity: string;
  }) {
    const price = input.price.trim() === "" ? null : Number(input.price);
    const quantity = Number(input.quantity || 0);

    if (!input.name.trim()) {
      setMessage("请填写配件名称");
      return false;
    }
    if (price !== null && (!Number.isFinite(price) || price < 0)) {
      setMessage("价格必须是大于等于 0 的数字");
      return false;
    }
    if (!Number.isInteger(quantity) || quantity < 0) {
      setMessage("库存必须是大于等于 0 的整数");
      return false;
    }

    setIsSubmitting(true);
    setMessage("");

    try {
      const { data } = await apiPatch<{ data: InventorySku }>(`/api/skus/${id}`, {
        name: input.name.trim(),
        modelName: input.modelName.trim() || null,
        partName: input.partName.trim() || null,
        price,
        quantity,
      });

      setSkus(current => current.map(item => item.id === id ? data : item));
      setMessage(`已更新：${data.name}`);
      return true;
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "更新配件失败");
      return false;
    } finally {
      setIsSubmitting(false);
    }
  }

  async function deleteSku(id: string, name: string) {
    setIsSubmitting(true);
    setMessage("");

    try {
      await apiDelete(`/api/skus/${id}`);
      setSkus(current => current.filter(item => item.id !== id));
      setMessage(`已删除：${name}`);
      return true;
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "删除配件失败");
      return false;
    } finally {
      setIsSubmitting(false);
    }
  }

  return { skus, isUsingApi, isSubmitting, message, createSku, updateSku, deleteSku };
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("zh-CN").format(value);
}

function formatMovementTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" });
}

function movementMeta(type: string) {
  if (type === "IN") return { title: "入库完成", color: "bg-emerald-500", text: "text-emerald-500" };
  if (type === "OUT") return { title: "出库完成", color: "bg-orange-500", text: "text-foreground" };
  return { title: "库存调整", color: "bg-blue-500", text: "text-muted-foreground" };
}

// ── Static data ───────────────────────────────────────────────────────────────

const quickActions = [
  { label: "入库",     icon: ArrowDownToLine, color: "bg-emerald-500/15 text-emerald-500", path: "/scan" },
  { label: "出库",     icon: ArrowUpFromLine, color: "bg-orange-500/15 text-orange-500",   path: "/scan" },
  { label: "批量出库", icon: Boxes,           color: "bg-blue-500/15 text-blue-500",        path: "/scan" },
  { label: "商品管理", icon: ShoppingBag,     color: "bg-violet-500/15 text-violet-500",    path: "/manage" },
  { label: "分类管理", icon: Layers3,         color: "bg-cyan-500/15 text-cyan-500",        path: "/manage/categories" },
  { label: "出入库记录", icon: Archive,       color: "bg-pink-500/15 text-pink-500",        path: "/history" },
  { label: "数据统计", icon: BarChart3,       color: "bg-amber-500/15 text-amber-500",      path: "/stats" },
  { label: "库存盘点", icon: ClipboardCheck,  color: "bg-teal-500/15 text-teal-500",        path: "/scan" },
  { label: "备份恢复", icon: DatabaseBackup,  color: "bg-slate-500/15 text-slate-400",      path: "/" },
];

const products = [
  { name: "iPhone 14 Pro 屏幕总成",  model: "A2892 / 原装拆机",   phone: "iPhone 14 Pro", finish: "深空黑",  stock: 12, price: "¥850",  status: "正常",  palette: "from-slate-900 via-zinc-700 to-slate-500",   camera: "triple" },
  { name: "华为 Mate 60 电池",        model: "ALN-AL00 / 官方原厂", phone: "Mate 60",       finish: "雅川青",  stock: 3,  price: "¥120",  status: "低库存", palette: "from-emerald-900 via-teal-600 to-cyan-300",   camera: "ring" },
  { name: "小米 13 尾插排线",         model: "2211133C / 全新",     phone: "Xiaomi 13",     finish: "旷野绿",  stock: 45, price: "¥35",   status: "正常",  palette: "from-lime-900 via-green-600 to-lime-200",     camera: "square" },
  { name: "iPhone 13 听筒",           model: "A2634 / 原装",        phone: "iPhone 13",     finish: "星光色",  stock: 0,  price: "¥45",   status: "缺货",  palette: "from-stone-300 via-zinc-100 to-white",        camera: "dual" },
  { name: "iPhone 15 Pro Max 后壳",   model: "A3108 / 原装拆机",    phone: "15 Pro Max",    finish: "钛原色",  stock: 8,  price: "¥350",  status: "正常",  palette: "from-stone-700 via-neutral-500 to-amber-100", camera: "triple" },
  { name: "三星 S24 Ultra 摄像头",    model: "SM-S9280 / 原厂",     phone: "S24 Ultra",     finish: "钛灰",    stock: 6,  price: "¥260",  status: "正常",  palette: "from-zinc-800 via-zinc-500 to-slate-200",     camera: "lenses" },
];

const chartData = [
  { name: "一", in: 4000, out: 2400 }, { name: "二", in: 3000, out: 1398 },
  { name: "三", in: 2000, out: 9800 }, { name: "四", in: 2780, out: 3908 },
  { name: "五", in: 1890, out: 4800 }, { name: "六", in: 2390, out: 3800 },
  { name: "日", in: 3490, out: 4300 },
];

const historyLog = [
  { date: "今天", items: [
    { type: "out",   title: "批量出库 - 南山维修点", count: "12 件", time: "14:30", price: "¥2,400" },
    { type: "in",    title: "采购入库 - 华强北批",   count: "86 件", time: "09:15", price: "¥5,600" },
  ]},
  { date: "昨天", items: [
    { type: "out",   title: "零售出库",              count: "1 件",  time: "18:20", price: "¥120" },
    { type: "out",   title: "批量出库 - 福田店",     count: "45 件", time: "11:45", price: "¥8,900" },
    { type: "check", title: "库存盘点 - 电池类",     count: "差异 -2", time: "08:30", price: "-" },
  ]},
];

function groupMovementsByDate(movements: InventoryMovement[]) {
  const today = new Date().toDateString();
  const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toDateString();
  const groups = new Map<string, InventoryMovement[]>();

  movements.forEach(item => {
    const date = new Date(item.createdAt);
    const key = date.toDateString() === today
      ? "今天"
      : date.toDateString() === yesterday
        ? "昨天"
        : date.toLocaleDateString("zh-CN", { month: "2-digit", day: "2-digit" });
    groups.set(key, [...(groups.get(key) ?? []), item]);
  });

  return [...groups.entries()].map(([date, items]) => ({ date, items }));
}

// ── PhoneModelArt ─────────────────────────────────────────────────────────────

const accentCfg: Record<string, { hex: string; rgb: string; label: string }> = {
  triple: { hex: "#22d3ee", rgb: "34,211,238",  label: "摄像头" },
  dual:   { hex: "#a78bfa", rgb: "167,139,250", label: "双摄" },
  lenses: { hex: "#f472b6", rgb: "244,114,182", label: "四摄" },
  ring:   { hex: "#34d399", rgb: "52,211,153",  label: "电池" },
  square: { hex: "#fbbf24", rgb: "251,191,36",  label: "排线" },
};

function PhoneModelArt({ phone, finish, palette, camera }: { phone: string; finish: string; palette: string; camera: string }) {
  const cfg = accentCfg[camera] ?? accentCfg.triple;
  const moduleType = camera === "ring" ? "battery" : camera === "square" ? "flex" : "camera";
  const lensCount = camera === "lenses" ? 4 : camera === "dual" ? 2 : 3;
  const brand = /iPhone|Apple/i.test(phone) ? "Apple" : /华为|Mate|HUAWEI/i.test(phone) ? "HUAWEI" : /小米|Xiaomi/i.test(phone) ? "Xiaomi" : /三星|Samsung/i.test(phone) ? "Samsung" : phone.split(" ")[0].slice(0, 7);

  return (
    <div className="relative shrink-0" style={{ width: 80, height: 94 }}>
      <div style={{ position: "absolute", inset: -10, borderRadius: 26, background: `radial-gradient(ellipse at 40% 60%, rgba(${cfg.rgb},0.28), transparent 70%)`, pointerEvents: "none" }} />
      <div className="relative h-full w-full overflow-hidden" style={{ borderRadius: 18, background: "linear-gradient(160deg, #0d111c 0%, #070a12 100%)", boxShadow: `0 0 0 1px rgba(${cfg.rgb},0.22), 0 10px 30px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.06)` }}>
        <div className={`absolute inset-0 bg-gradient-to-br ${palette} opacity-[0.18]`} />
        <div style={{ position: "absolute", inset: 0, opacity: 0.18, backgroundImage: `radial-gradient(rgba(${cfg.rgb},0.9) 1px, transparent 1px)`, backgroundSize: "8px 8px" }} />
        <motion.div animate={{ y: ["-20%", "120%"] }} transition={{ repeat: Infinity, duration: 3, ease: "linear", repeatDelay: 1.5 }} style={{ position: "absolute", left: 0, right: 0, height: 28, pointerEvents: "none", background: `linear-gradient(to bottom, transparent, rgba(${cfg.rgb},0.12), transparent)` }} />
        <div style={{ position: "absolute", left: 10, top: 20, right: 10, bottom: 12, borderRadius: 13, background: "linear-gradient(155deg, rgba(255,255,255,0.06) 0%, rgba(255,255,255,0.01) 100%)", boxShadow: `inset 0 1px 0 rgba(255,255,255,0.07), 0 0 0 1px rgba(${cfg.rgb},0.18)`, overflow: "hidden" }}>
          {moduleType === "camera" && (
            <div style={{ position: "absolute", top: 7, left: 7, borderRadius: 9, background: "rgba(0,0,0,0.75)", padding: 5, boxShadow: `0 0 0 1px rgba(${cfg.rgb},0.35), 0 0 12px rgba(${cfg.rgb},0.22)` }}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 4 }}>
                {Array.from({ length: lensCount }).map((_, i) => (
                  <div key={i} style={{ width: 9, height: 9, borderRadius: "50%", background: "radial-gradient(circle at 35% 35%, #1a1d2e, #040608)", outline: `1px solid rgba(${cfg.rgb},0.55)`, boxShadow: `0 0 7px rgba(${cfg.rgb},0.65)`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <div style={{ width: 3, height: 3, borderRadius: "50%", background: `rgba(${cfg.rgb},0.55)` }} />
                  </div>
                ))}
              </div>
              <div style={{ marginTop: 3, width: 4, height: 4, borderRadius: "50%", background: "#fef08a", boxShadow: "0 0 5px rgba(254,240,138,0.8)", marginLeft: "auto", marginRight: "auto" }} />
            </div>
          )}
          {moduleType === "battery" && (
            <div style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%, -56%)", display: "flex", flexDirection: "column", alignItems: "center", gap: 2 }}>
              <div style={{ width: 12, height: 4, borderRadius: "3px 3px 0 0", background: `rgba(${cfg.rgb},0.45)` }} />
              <div style={{ width: 22, height: 34, borderRadius: 6, background: "#060a10", boxShadow: `0 0 0 1px rgba(${cfg.rgb},0.55), 0 0 14px rgba(${cfg.rgb},0.25)`, overflow: "hidden", position: "relative" }}>
                <div style={{ position: "absolute", bottom: 2, left: 2, right: 2, height: "65%", borderRadius: 4, background: `linear-gradient(to top, ${cfg.hex}, rgba(${cfg.rgb},0.35))`, boxShadow: `0 0 10px rgba(${cfg.rgb},0.6)` }} />
                <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}><span style={{ fontSize: 7, fontWeight: 900, color: "white", opacity: 0.9 }}>65%</span></div>
              </div>
            </div>
          )}
          {moduleType === "flex" && (
            <div style={{ position: "absolute", inset: 6, overflow: "hidden", borderRadius: 8, background: "#030509" }}>
              <svg width="100%" height="100%" viewBox="0 0 56 66" style={{ opacity: 0.85 }}>
                <line x1="4" y1="12" x2="28" y2="12" stroke={cfg.hex} strokeWidth="1.5" strokeLinecap="round" />
                <line x1="28" y1="12" x2="28" y2="34" stroke={cfg.hex} strokeWidth="1.5" strokeLinecap="round" />
                <line x1="28" y1="34" x2="46" y2="34" stroke={cfg.hex} strokeWidth="1.5" strokeLinecap="round" />
                <circle cx="28" cy="12" r="2.5" fill={cfg.hex} opacity="0.9" />
                <circle cx="28" cy="34" r="2.5" fill={cfg.hex} opacity="0.9" />
                <rect x="34" y="44" width="14" height="10" rx="2" fill="none" stroke={cfg.hex} strokeWidth="1.2" />
              </svg>
            </div>
          )}
          <div style={{ position: "absolute", bottom: 4, left: 4, right: 4, borderRadius: 6, background: `rgba(${cfg.rgb},0.1)`, padding: "2px 5px", textAlign: "center" }}>
            <span style={{ fontSize: 6, fontWeight: 800, color: `rgba(${cfg.rgb},0.95)`, letterSpacing: "0.07em" }}>{finish.slice(0, 8)}</span>
          </div>
        </div>
        <div style={{ position: "absolute", top: 5, left: 5 }}>
          <span style={{ fontSize: 6, fontWeight: 900, letterSpacing: "0.1em", color: "rgba(255,255,255,0.45)", background: "rgba(0,0,0,0.55)", padding: "1.5px 4px", borderRadius: 4, display: "block" }}>{brand.toUpperCase().slice(0, 7)}</span>
        </div>
        <div style={{ position: "absolute", top: 5, right: 6, width: 6, height: 6, borderRadius: "50%", background: cfg.hex, boxShadow: `0 0 6px ${cfg.hex}, 0 0 14px rgba(${cfg.rgb},0.5)` }} />
        <div style={{ position: "absolute", top: 0, left: 18, right: 18, height: 1, borderRadius: "100%", background: "rgba(255,255,255,0.18)" }} />
      </div>
    </div>
  );
}

// ── Tab pages ─────────────────────────────────────────────────────────────────

function HomeTab() {
  const navigate = useNavigate();
  const { summary, lowStockItems, movements, isUsingApi } = useInventoryDashboard();
  const todayIn = summary.today?.IN?.quantity ?? 0;
  const todayOut = summary.today?.OUT?.quantity ?? 0;
  const todayAdjust = Math.abs(summary.today?.ADJUST?.quantity ?? 0);
  const todayOperations = Object.values(summary.today ?? {}).reduce((sum, item) => sum + item.count, 0);
  const stats = [
    { label: "配件总数", value: formatNumber(summary.skuCount), tone: "bg-blue-500", detail: isUsingApi ? "来自数据库" : "等待后端", accent: "rgba(59,130,246,0.15)" },
    { label: "库存总量", value: formatNumber(summary.totalQuantity), tone: "bg-emerald-500", detail: "实时汇总", accent: "rgba(16,185,129,0.15)" },
    { label: "低库存", value: formatNumber(summary.lowStockCount), tone: "bg-orange-500", detail: "低于阈值", accent: "rgba(249,115,22,0.15)" },
  ];

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="h-full overflow-y-auto px-5 pb-[calc(env(safe-area-inset-bottom)+8rem)] [scrollbar-width:none]">
      <header className="sticky top-0 z-20 -mx-5 flex items-center justify-between bg-background/85 px-5 pb-3 pt-3 backdrop-blur-2xl">
        <div>
          <p className="text-sm font-semibold text-primary">手机配件库存</p>
          <h1 className="text-[34px] font-extrabold leading-tight tracking-[-0.04em]">库存总览</h1>
        </div>
        <button className="relative grid h-11 w-11 place-items-center rounded-full bg-card shadow-sm ring-1 ring-border active:scale-95">
          <Bell className="h-5 w-5" />
          <span className="absolute right-2.5 top-2.5 h-2.5 w-2.5 rounded-full bg-orange-500 ring-2 ring-card" />
        </button>
      </header>

      <div className="mt-2 flex items-center gap-3 rounded-2xl bg-muted/80 px-4 py-3 text-muted-foreground shadow-inner">
        <Search className="h-5 w-5" /><span className="text-[15px]">搜索配件名称、型号、品牌</span>
        <QrCode className="ml-auto h-5 w-5 text-primary" />
      </div>

      <section className="mt-5 grid grid-cols-3 gap-3">
        {stats.map(item => (
          <motion.div whileTap={{ scale: 0.97 }} key={item.label} className="relative overflow-hidden rounded-[24px] bg-card p-3.5 shadow-[0_8px_26px_rgba(30,41,59,0.08)] ring-1 ring-border/70">
            <div className="absolute inset-0 opacity-60" style={{ background: `radial-gradient(circle at 20% 20%, ${item.accent}, transparent 65%)` }} />
            <div className={`relative mb-3 h-2 w-8 rounded-full ${item.tone}`} />
            <p className="relative text-xs font-semibold text-muted-foreground">{item.label}</p>
            <p className="relative mt-1 text-2xl font-extrabold tracking-[-0.04em]">{item.value}</p>
            <p className="relative mt-1 text-[11px] text-muted-foreground">{item.detail}</p>
          </motion.div>
        ))}
      </section>

      <section className="relative mt-5 overflow-hidden rounded-[30px] p-5 text-white shadow-[0_18px_50px_rgba(15,159,143,0.35)]" style={{ background: "linear-gradient(135deg, #0c7a70 0%, #0f9f8f 35%, #7c3aed 100%)" }}>
        <div className="pointer-events-none absolute inset-0 opacity-[0.07]" style={{ backgroundImage: "linear-gradient(rgba(255,255,255,0.7) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.7) 1px, transparent 1px)", backgroundSize: "20px 20px" }} />
        <div className="relative flex items-start justify-between">
          <div><p className="text-sm font-semibold opacity-75">今日效率</p><h2 className="mt-1 text-3xl font-extrabold tracking-[-0.04em]">{formatNumber(todayOperations)} 次操作</h2></div>
          <div className="grid h-10 w-10 place-items-center rounded-2xl bg-white/15 backdrop-blur"><Zap className="h-5 w-5" /></div>
        </div>
        <div className="relative mt-5 grid grid-cols-3 gap-2 text-center text-xs">
          <div className="rounded-2xl bg-white/12 p-3 backdrop-blur ring-1 ring-white/10"><b className="block text-lg">{formatNumber(todayIn)}</b>入库</div>
          <div className="rounded-2xl bg-white/12 p-3 backdrop-blur ring-1 ring-white/10"><b className="block text-lg">{formatNumber(todayOut)}</b>出库</div>
          <div className="rounded-2xl bg-white/12 p-3 backdrop-blur ring-1 ring-white/10"><b className="block text-lg">{formatNumber(todayAdjust)}</b>调整</div>
        </div>
      </section>

      <div className="mb-3 mt-7 flex items-end justify-between">
        <h2 className="text-xl font-extrabold tracking-[-0.03em]">快捷操作</h2>
        <button className="text-sm font-bold text-primary active:opacity-70">自定义</button>
      </div>
      <section className="grid grid-cols-3 gap-3">
        {quickActions.map(({ label, icon: Icon, color, path }) => (
          <button key={label} onClick={() => navigate(path)} className="flex h-[86px] flex-col items-center justify-center gap-2 rounded-[24px] bg-card shadow-sm ring-1 ring-border/70 transition active:scale-95 active:bg-accent">
            <span className={`grid h-10 w-10 place-items-center rounded-2xl ${color}`}><Icon className="h-5 w-5" /></span>
            <span className="text-xs font-semibold">{label}</span>
          </button>
        ))}
      </section>

      <div className="mb-3 mt-7 flex items-end justify-between">
        <h2 className="text-xl font-extrabold tracking-[-0.03em]">低库存预警</h2>
        <button className="text-sm font-bold text-primary active:opacity-70">查看全部</button>
      </div>
      <section className="space-y-2.5">
        {lowStockItems.length === 0 ? (
          <div className="rounded-[22px] bg-card p-4 text-sm font-semibold text-muted-foreground shadow-sm ring-1 ring-border/70">暂无低库存配件</div>
        ) : lowStockItems.slice(0, 3).map((item, index) => (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }} key={item.id} className="flex items-center gap-3 rounded-[22px] bg-card p-3 shadow-sm ring-1 ring-border/70">
            <div className="grid h-11 w-11 place-items-center rounded-2xl bg-orange-500/12 text-orange-600"><PackagePlus className="h-5 w-5" /></div>
            <div className="min-w-0 flex-1"><p className="truncate text-sm font-bold">{item.sku.name}</p><p className="truncate text-xs text-muted-foreground">{item.sku.modelName ?? item.sku.category?.name ?? "未设置型号"}</p></div>
            <motion.span animate={{ opacity: [1, 0.5, 1] }} transition={{ repeat: Infinity, duration: 1.8 }} className="rounded-full bg-orange-500/12 px-2.5 py-1 text-sm font-bold text-orange-600">{item.quantity}</motion.span>
          </motion.div>
        ))}
      </section>

      <div className="mb-3 mt-7 flex items-end justify-between">
        <h2 className="text-xl font-extrabold tracking-[-0.03em]">最近记录</h2>
        <button className="text-sm font-bold text-primary active:opacity-70">筛选</button>
      </div>
      <section className="rounded-[26px] bg-card p-2 shadow-sm ring-1 ring-border/70">
        {movements.length === 0 ? (
          <div className="rounded-[20px] p-3 text-sm font-semibold text-muted-foreground">暂无出入库记录</div>
        ) : movements.slice(0, 3).map(item => {
          const meta = movementMeta(item.type);
          return (
          <div key={item.id} className="flex items-center gap-3 rounded-[20px] p-3">
            <span className={`h-3 w-3 rounded-full ${meta.color}`} />
            <div className="flex-1"><p className="text-sm font-bold">{meta.title}</p><p className="text-xs text-muted-foreground">{item.sku.name} {item.quantity} 件</p></div>
            <span className="text-xs font-semibold text-muted-foreground">{formatMovementTime(item.createdAt)}</span>
          </div>
        )})}
      </section>
    </motion.div>
  );
}

function ManageTab() {
  const navigate = useNavigate();
  const { categories } = useAppData();
  const { skus, isUsingApi, isSubmitting, message, createSku, updateSku, deleteSku } = useSkuCatalog();
  const [form, setForm] = useState({
    categoryId: "",
    name: "",
    modelName: "",
    partName: "",
    price: "",
    quantity: "0",
  });
  const [editingSkuId, setEditingSkuId] = useState("");
  const [editForm, setEditForm] = useState({
    name: "",
    modelName: "",
    partName: "",
    price: "",
    quantity: "0",
  });
  const displayApiSkus = isUsingApi && skus.length > 0;

  useEffect(() => {
    setForm(current => current.categoryId ? current : { ...current, categoryId: categories[0]?.id ?? "" });
  }, [categories]);

  async function handleCreateSku(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const created = await createSku(form);
    if (!created) return;
    setForm(current => ({
      ...current,
      name: "",
      modelName: "",
      partName: "",
      price: "",
      quantity: "0",
    }));
  }

  function startEditSku(sku: InventorySku) {
    setEditingSkuId(sku.id);
    setEditForm({
      name: sku.name,
      modelName: sku.modelName ?? "",
      partName: sku.partName ?? "",
      price: sku.price?.price != null ? String(sku.price.price) : "",
      quantity: String(sku.inventory?.quantity ?? 0),
    });
  }

  async function handleUpdateSku(event: FormEvent<HTMLFormElement>, skuId: string) {
    event.preventDefault();
    const updated = await updateSku(skuId, editForm);
    if (updated) setEditingSkuId("");
  }

  async function handleDeleteSku(sku: InventorySku) {
    if (!window.confirm(`确定删除「${sku.name}」吗？相关价格、库存和流水也会一起删除。`)) return;
    const deleted = await deleteSku(sku.id, sku.name);
    if (deleted && editingSkuId === sku.id) setEditingSkuId("");
  }

  return (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="h-full overflow-y-auto px-5 pb-[calc(env(safe-area-inset-bottom)+8rem)] [scrollbar-width:none]">
      <header className="sticky top-0 z-20 -mx-5 flex items-center justify-between bg-background/85 px-5 pb-3 pt-3 backdrop-blur-2xl">
        <div>
          <p className="text-sm font-semibold text-primary">{displayApiSkus ? skus.length : products.length} 件{displayApiSkus ? "真实配件" : "热门配件"}</p>
          <h1 className="text-[34px] font-extrabold leading-tight tracking-[-0.04em]">商品管理</h1>
        </div>
        <button className="grid h-10 w-10 place-items-center rounded-full bg-primary text-primary-foreground shadow-sm active:scale-95"><Plus className="h-5 w-5" /></button>
      </header>

      {/* Category management entry */}
      <button onClick={() => navigate("/manage/categories")} className="mt-3 flex w-full items-center gap-3 rounded-[24px] bg-primary/10 px-4 py-4 text-left ring-1 ring-primary/20 transition active:scale-[0.98]">
        <span className="grid h-11 w-11 place-items-center rounded-[18px] bg-primary/15"><Layers3 className="h-5 w-5 text-primary" /></span>
        <div className="flex-1">
          <p className="text-sm font-extrabold text-primary">分类管理</p>
          <p className="text-xs text-muted-foreground">管理报价分类、型号和库存</p>
        </div>
        <ChevronRight className="h-5 w-5 text-primary/50" />
      </button>

      <div className="mt-2 flex items-center gap-3 rounded-2xl bg-muted/80 px-4 py-3 text-muted-foreground shadow-inner">
        <Search className="h-5 w-5" /><span className="text-[15px]">搜索分类、子类和报价...</span>
        <Filter className="ml-auto h-5 w-5 text-primary" />
      </div>

      <div className="mt-4 flex gap-2 overflow-x-auto pb-2 [scrollbar-width:none]">
        {["全部", "苹果", "屏幕", "电池", "后壳", "充电", "外设"].map((tag, i) => (
          <button key={tag} className={`whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-semibold transition ${i === 0 ? "bg-primary text-primary-foreground shadow-md" : "bg-card text-muted-foreground ring-1 ring-border"}`}>{tag}</button>
        ))}
      </div>

      <form onSubmit={handleCreateSku} className="mt-5 rounded-[28px] bg-card p-4 shadow-sm ring-1 ring-border/70">
        <div className="mb-4 flex items-start gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-[18px] bg-primary/10 text-primary"><PackagePlus className="h-5 w-5" /></span>
          <div>
            <p className="text-base font-extrabold tracking-[-0.02em]">新增配件入库资料</p>
            <p className="text-xs font-semibold text-muted-foreground">先建 SKU，再到扫码页做入库/出库流水</p>
          </div>
        </div>

        <div className="grid gap-3">
          <select value={form.categoryId} onChange={event => setForm(current => ({ ...current, categoryId: event.target.value }))} className="h-11 rounded-2xl bg-muted px-3 text-sm font-bold outline-none ring-1 ring-border focus:ring-primary/40">
            <option value="">选择分类</option>
            {categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
          </select>
          <input value={form.name} onChange={event => setForm(current => ({ ...current, name: event.target.value }))} className="h-11 rounded-2xl bg-muted px-3 text-sm font-bold outline-none ring-1 ring-border placeholder:text-muted-foreground/70 focus:ring-primary/40" placeholder="配件名称，例如 iPhone 14 Pro 听筒排线" />
          <div className="grid grid-cols-2 gap-3">
            <input value={form.modelName} onChange={event => setForm(current => ({ ...current, modelName: event.target.value }))} className="h-11 rounded-2xl bg-muted px-3 text-sm font-bold outline-none ring-1 ring-border placeholder:text-muted-foreground/70 focus:ring-primary/40" placeholder="适配型号" />
            <input value={form.partName} onChange={event => setForm(current => ({ ...current, partName: event.target.value }))} className="h-11 rounded-2xl bg-muted px-3 text-sm font-bold outline-none ring-1 ring-border placeholder:text-muted-foreground/70 focus:ring-primary/40" placeholder="部件类型" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input value={form.price} onChange={event => setForm(current => ({ ...current, price: event.target.value }))} inputMode="decimal" className="h-11 rounded-2xl bg-muted px-3 text-sm font-bold outline-none ring-1 ring-border placeholder:text-muted-foreground/70 focus:ring-primary/40" placeholder="价格" />
            <input value={form.quantity} onChange={event => setForm(current => ({ ...current, quantity: event.target.value }))} inputMode="numeric" className="h-11 rounded-2xl bg-muted px-3 text-sm font-bold outline-none ring-1 ring-border placeholder:text-muted-foreground/70 focus:ring-primary/40" placeholder="初始库存" />
          </div>
        </div>

        <div className="mt-4 flex items-center gap-3">
          <button disabled={isSubmitting} className="flex-1 rounded-2xl bg-primary px-4 py-3 text-sm font-extrabold text-primary-foreground shadow-sm transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60">
            {isSubmitting ? "保存中..." : "保存到数据库"}
          </button>
          {message && <p className="min-w-0 flex-1 text-xs font-bold text-muted-foreground">{message}</p>}
        </div>
      </form>

      <div className="mb-3 mt-7 flex items-end justify-between">
        <h2 className="text-xl font-extrabold tracking-[-0.03em]">{displayApiSkus ? "数据库配件" : "热门型号配件"}</h2>
        <button className="text-sm font-bold text-primary active:opacity-70">{displayApiSkus ? "实时库存" : "按机型"}</button>
      </div>
      <section className="space-y-3">
        {displayApiSkus ? skus.map((sku, i) => {
          const quantity = sku.inventory?.quantity ?? 0;
          const threshold = sku.inventory?.lowStockThreshold ?? 10;
          const status = quantity <= 0 ? "缺货" : quantity < threshold ? "低库存" : "正常";
          const isEditing = editingSkuId === sku.id;
          return (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.035 }} key={sku.id} className="flex gap-3 rounded-[26px] bg-card p-3 shadow-sm ring-1 ring-border/70">
            <div className="relative grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-[22px] bg-gradient-to-br from-slate-900 via-slate-700 to-slate-500 text-white">
              <Smartphone className="h-9 w-9" />
              <span className="absolute bottom-2 rounded-full bg-white/18 px-2 py-0.5 text-[10px] font-black backdrop-blur">{quantity}</span>
            </div>
            <div className="min-w-0 flex-1 py-1">
              {isEditing ? (
                <form onSubmit={event => handleUpdateSku(event, sku.id)} className="space-y-2">
                  <input value={editForm.name} onChange={event => setEditForm(current => ({ ...current, name: event.target.value }))} className="h-10 w-full rounded-2xl bg-muted px-3 text-sm font-bold outline-none ring-1 ring-border focus:ring-primary/40" placeholder="配件名称" />
                  <div className="grid grid-cols-2 gap-2">
                    <input value={editForm.modelName} onChange={event => setEditForm(current => ({ ...current, modelName: event.target.value }))} className="h-10 rounded-2xl bg-muted px-3 text-xs font-bold outline-none ring-1 ring-border focus:ring-primary/40" placeholder="型号" />
                    <input value={editForm.partName} onChange={event => setEditForm(current => ({ ...current, partName: event.target.value }))} className="h-10 rounded-2xl bg-muted px-3 text-xs font-bold outline-none ring-1 ring-border focus:ring-primary/40" placeholder="部件" />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input value={editForm.price} onChange={event => setEditForm(current => ({ ...current, price: event.target.value }))} inputMode="decimal" className="h-10 rounded-2xl bg-muted px-3 text-xs font-bold outline-none ring-1 ring-border focus:ring-primary/40" placeholder="价格" />
                    <input value={editForm.quantity} onChange={event => setEditForm(current => ({ ...current, quantity: event.target.value }))} inputMode="numeric" className="h-10 rounded-2xl bg-muted px-3 text-xs font-bold outline-none ring-1 ring-border focus:ring-primary/40" placeholder="库存" />
                  </div>
                  <div className="flex gap-2">
                    <button disabled={isSubmitting} className="flex flex-1 items-center justify-center gap-1 rounded-2xl bg-primary px-3 py-2 text-xs font-extrabold text-primary-foreground disabled:opacity-60"><Check className="h-4 w-4" />保存</button>
                    <button type="button" onClick={() => setEditingSkuId("")} className="flex flex-1 items-center justify-center gap-1 rounded-2xl bg-muted px-3 py-2 text-xs font-extrabold text-muted-foreground"><X className="h-4 w-4" />取消</button>
                  </div>
                </form>
              ) : (
                <>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-[15px] font-extrabold leading-tight">{sku.name}</p>
                    <p className="mt-1 truncate text-xs font-semibold text-muted-foreground">{sku.modelName || sku.partName || "未设置型号"}</p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${status === "正常" ? "bg-emerald-500/10 text-emerald-600" : status === "缺货" ? "bg-red-500/10 text-red-600" : "bg-orange-500/10 text-orange-600"}`}>{status}</span>
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <p className="text-base font-black text-primary">{sku.price?.price != null ? `¥${sku.price.price}` : "未定价"}</p>
                  <div className="flex items-center gap-1.5">
                    <p className="rounded-full bg-muted px-2.5 py-1 text-xs font-bold text-muted-foreground">库存 {quantity}</p>
                    <button type="button" onClick={() => startEditSku(sku)} className="grid h-7 w-7 place-items-center rounded-full bg-primary/10 text-primary active:scale-95"><Pencil className="h-3.5 w-3.5" /></button>
                    <button type="button" onClick={() => handleDeleteSku(sku)} disabled={isSubmitting} className="grid h-7 w-7 place-items-center rounded-full bg-red-500/10 text-red-600 active:scale-95 disabled:opacity-50"><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>
                </div>
                </>
              )}
            </div>
          </motion.div>
        )}) : products.map((p, i) => (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.035 }} key={p.name} className="flex gap-3 rounded-[26px] bg-card p-3 shadow-sm ring-1 ring-border/70">
            <PhoneModelArt phone={p.phone} finish={p.finish} palette={p.palette} camera={p.camera} />
            <div className="min-w-0 flex-1 py-1">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-[15px] font-extrabold leading-tight">{p.name}</p>
                  <p className="mt-1 truncate text-xs font-semibold text-muted-foreground">{p.model}</p>
                </div>
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${p.status === "正常" ? "bg-emerald-500/10 text-emerald-600" : p.status === "缺货" ? "bg-red-500/10 text-red-600" : "bg-orange-500/10 text-orange-600"}`}>{p.status}</span>
              </div>
              <div className="mt-3 flex items-center justify-between">
                <p className="text-base font-black text-primary">{p.price}</p>
                <p className="rounded-full bg-muted px-2.5 py-1 text-xs font-bold text-muted-foreground">库存 {p.stock}</p>
              </div>
            </div>
          </motion.div>
        ))}
      </section>
    </motion.div>
  );
}

function ScanTab() {
  const {
    skus,
    selectedSku,
    selectedSkuId,
    setSelectedSkuId,
    quantity,
    setQuantity,
    message,
    isSubmitting,
    submit,
  } = useInventoryOperator();

  return (
    <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="h-full overflow-y-auto px-5 pb-[calc(env(safe-area-inset-bottom)+8rem)] [scrollbar-width:none]">
      <header className="sticky top-0 z-20 -mx-5 bg-background/85 px-5 pb-3 pt-3 backdrop-blur-2xl">
        <h1 className="text-[34px] font-extrabold leading-tight tracking-[-0.04em]">扫码操作</h1>
      </header>
      <div className="relative mt-4 aspect-[4/5] overflow-hidden rounded-[32px] bg-black shadow-xl">
        {["absolute top-6 left-6 border-t-2 border-l-2 rounded-tl-lg w-8 h-8", "absolute top-6 right-6 border-t-2 border-r-2 rounded-tr-lg w-8 h-8", "absolute bottom-6 left-6 border-b-2 border-l-2 rounded-bl-lg w-8 h-8", "absolute bottom-6 right-6 border-b-2 border-r-2 rounded-br-lg w-8 h-8"].map((cls, i) => (
          <div key={i} className={`${cls} border-primary`} />
        ))}
        <motion.div animate={{ y: ["15%", "380%", "15%"] }} transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }} className="absolute left-10 right-10" style={{ height: 2, background: "linear-gradient(to right, transparent, #0f9f8f, #2dd4bf, #0f9f8f, transparent)", boxShadow: "0 0 18px 4px rgba(15,159,143,0.6)" }} />
        <div className="absolute inset-0 grid place-items-center"><QrCode className="h-14 w-14 text-white/15" /></div>
        <button className="absolute bottom-6 left-1/2 -translate-x-1/2 rounded-full bg-white/18 p-3 backdrop-blur-md ring-1 ring-white/20 active:scale-95"><Flashlight className="h-6 w-6 text-white" /></button>
        <div className="absolute top-6 left-1/2 -translate-x-1/2 rounded-full bg-black/50 px-4 py-1.5 backdrop-blur ring-1 ring-white/10">
          <div className="flex items-center gap-2">
            <motion.div animate={{ opacity: [1, 0.3, 1] }} transition={{ repeat: Infinity, duration: 1.2 }} className="h-2 w-2 rounded-full bg-primary" />
            <span className="text-xs font-bold text-white/80">扫描中...</span>
          </div>
        </div>
      </div>
      <div className="mt-6 grid grid-cols-2 gap-3">
        <button onClick={() => submit("in")} disabled={isSubmitting || !selectedSkuId} className="flex items-center justify-center gap-2 rounded-2xl py-4 text-white shadow-[0_8px_24px_rgba(15,159,143,0.35)] transition active:scale-95 disabled:opacity-50" style={{ background: "linear-gradient(135deg, #0c7a70, #0f9f8f)" }}>
          <ArrowDownToLine className="h-5 w-5" /><span className="font-bold">扫码入库</span>
        </button>
        <button onClick={() => submit("out")} disabled={isSubmitting || !selectedSkuId} className="flex items-center justify-center gap-2 rounded-2xl py-4 text-white shadow-[0_8px_24px_rgba(249,115,22,0.35)] transition active:scale-95 disabled:opacity-50" style={{ background: "linear-gradient(135deg, #c2410c, #f97316)" }}>
          <ArrowUpFromLine className="h-5 w-5" /><span className="font-bold">扫码出库</span>
        </button>
      </div>
      <section className="mt-4 rounded-[26px] bg-card p-4 shadow-sm ring-1 ring-border/70">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-extrabold tracking-[-0.03em]">库存操作</h2>
            <p className="mt-1 text-xs font-semibold text-muted-foreground">选择配件后执行真实入库或出库</p>
          </div>
          <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-bold text-primary">
            {skus.length} 个 SKU
          </span>
        </div>

        <label className="mt-4 block text-xs font-bold text-muted-foreground">配件</label>
        <select
          value={selectedSkuId}
          onChange={event => setSelectedSkuId(event.target.value)}
          className="mt-2 h-12 w-full rounded-2xl border border-border bg-muted px-3 text-sm font-bold outline-none focus:ring-2 focus:ring-primary/25"
        >
          {skus.length === 0 ? (
            <option value="">暂无 SKU</option>
          ) : skus.map(item => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>

        <div className="mt-3 grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-muted p-3">
            <p className="text-xs font-semibold text-muted-foreground">当前库存</p>
            <p className="mt-1 text-2xl font-extrabold tracking-[-0.04em]">{selectedSku?.inventory?.quantity ?? 0}</p>
          </div>
          <div className="rounded-2xl bg-muted p-3">
            <p className="text-xs font-semibold text-muted-foreground">报价</p>
            <p className="mt-1 text-2xl font-extrabold tracking-[-0.04em]">{selectedSku?.price?.price ? `¥${selectedSku.price.price}` : "未定"}</p>
          </div>
        </div>

        <label className="mt-4 block text-xs font-bold text-muted-foreground">操作数量</label>
        <input
          value={quantity}
          onChange={event => setQuantity(event.target.value)}
          inputMode="numeric"
          type="number"
          min={1}
          className="mt-2 h-12 w-full rounded-2xl border border-border bg-muted px-3 text-sm font-bold outline-none focus:ring-2 focus:ring-primary/25"
        />

        {message && (
          <p className="mt-3 rounded-2xl bg-muted px-3 py-2 text-xs font-bold text-muted-foreground">{message}</p>
        )}
      </section>
    </motion.div>
  );
}

function StatsTab() {
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="h-full overflow-y-auto px-5 pb-[calc(env(safe-area-inset-bottom)+8rem)] [scrollbar-width:none]">
      <header className="sticky top-0 z-20 -mx-5 bg-background/85 px-5 pb-3 pt-3 backdrop-blur-2xl">
        <h1 className="text-[34px] font-extrabold leading-tight tracking-[-0.04em]">数据统计</h1>
      </header>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="relative overflow-hidden rounded-[24px] bg-card p-4 shadow-sm ring-1 ring-border/70">
          <div className="absolute inset-0 opacity-40" style={{ background: "radial-gradient(circle at 20% 20%, rgba(16,185,129,0.15), transparent 60%)" }} />
          <div className="relative flex items-center gap-2 text-muted-foreground"><ArrowDownRight className="h-4 w-4 text-emerald-500" /><span className="text-xs font-semibold">本周入库</span></div>
          <p className="relative mt-2 text-2xl font-extrabold tracking-[-0.04em]">18,450</p>
          <p className="relative mt-1 text-[11px] text-muted-foreground">+12% 较上周</p>
        </div>
        <div className="relative overflow-hidden rounded-[24px] bg-card p-4 shadow-sm ring-1 ring-border/70">
          <div className="absolute inset-0 opacity-40" style={{ background: "radial-gradient(circle at 20% 20%, rgba(249,115,22,0.15), transparent 60%)" }} />
          <div className="relative flex items-center gap-2 text-muted-foreground"><ArrowUpRight className="h-4 w-4 text-orange-500" /><span className="text-xs font-semibold">本周出库</span></div>
          <p className="relative mt-2 text-2xl font-extrabold tracking-[-0.04em]">24,800</p>
          <p className="relative mt-1 text-[11px] text-muted-foreground">-5% 较上周</p>
        </div>
      </div>
      <div className="mt-4 rounded-[26px] bg-card p-5 shadow-sm ring-1 ring-border/70">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold">周流水趋势</h3>
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-emerald-500" />入库</span>
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-orange-500" />出库</span>
          </div>
        </div>
        <div className="mt-6 h-[200px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="cIn" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#10b981" stopOpacity={0.3} /><stop offset="95%" stopColor="#10b981" stopOpacity={0} /></linearGradient>
                <linearGradient id="cOut" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#f97316" stopOpacity={0.3} /><stop offset="95%" stopColor="#f97316" stopOpacity={0} /></linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="currentColor" className="opacity-10" />
              <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "currentColor", opacity: 0.5 }} />
              <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "currentColor", opacity: 0.5 }} />
              <Tooltip contentStyle={{ borderRadius: "12px", border: "none", boxShadow: "0 10px 25px rgba(0,0,0,0.1)", background: "var(--color-card)", color: "var(--color-foreground)" }} />
              <Area key="area-in" id="area-in" type="monotone" dataKey="in" name="入库" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#cIn)" />
              <Area key="area-out" id="area-out" type="monotone" dataKey="out" name="出库" stroke="#f97316" strokeWidth={3} fillOpacity={1} fill="url(#cOut)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
      <div className="relative mt-4 overflow-hidden rounded-[26px] p-5 text-white shadow-[0_18px_50px_rgba(15,159,143,0.30)]" style={{ background: "linear-gradient(135deg, #0c7a70 0%, #0f9f8f 40%, #7c3aed 100%)" }}>
        <div className="pointer-events-none absolute inset-0 opacity-[0.07]" style={{ backgroundImage: "linear-gradient(rgba(255,255,255,0.7) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.7) 1px, transparent 1px)", backgroundSize: "18px 18px" }} />
        <div className="relative flex items-center justify-between">
          <div><p className="text-sm font-semibold opacity-75">库存总估值</p><h2 className="mt-1 text-3xl font-extrabold tracking-[-0.04em]">¥ 1,284,500</h2></div>
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-white/18 backdrop-blur-md"><TrendingUp className="h-6 w-6" /></div>
        </div>
        <div className="relative mt-4 grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-xl bg-white/12 p-3 backdrop-blur"><p className="opacity-70">本月流水</p><p className="mt-1 font-extrabold">¥ 386,200</p></div>
          <div className="rounded-xl bg-white/12 p-3 backdrop-blur"><p className="opacity-70">毛利估算</p><p className="mt-1 font-extrabold">¥ 92,480</p></div>
        </div>
      </div>
    </motion.div>
  );
}

function HistoryTab() {
  const { movements, isUsingApi } = useInventoryDashboard();
  const movementGroups = isUsingApi ? groupMovementsByDate(movements) : [];

  return (
    <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} className="h-full overflow-y-auto px-5 pb-[calc(env(safe-area-inset-bottom)+8rem)] [scrollbar-width:none]">
      <header className="sticky top-0 z-20 -mx-5 bg-background/85 px-5 pb-3 pt-3 backdrop-blur-2xl">
        <h1 className="text-[34px] font-extrabold leading-tight tracking-[-0.04em]">出入库记录</h1>
      </header>
      <div className="mt-2 flex items-center gap-3 rounded-2xl bg-muted/80 px-4 py-3 text-muted-foreground shadow-inner">
        <Search className="h-5 w-5" /><span className="text-[15px]">搜索记录...</span>
        <Filter className="ml-auto h-5 w-5 text-primary" />
      </div>
      <div className="mt-6 space-y-6">
        {(movementGroups.length > 0 ? movementGroups : historyLog).map(group => (
          <div key={group.date}>
            <h3 className="mb-3 text-sm font-bold text-muted-foreground">{group.date}</h3>
            <div className="space-y-3">
              {group.items.map((item, i) => {
                const isApiItem = "sku" in item;
                const meta = isApiItem ? movementMeta(item.type) : null;
                const title = isApiItem ? `${meta?.title} - ${item.sku.name}` : item.title;
                const count = isApiItem ? `${item.quantity} 件` : item.count;
                const time = isApiItem ? formatMovementTime(item.createdAt) : item.time;
                const price = isApiItem ? `${item.beforeQuantity} -> ${item.afterQuantity}` : item.price;
                const type = isApiItem ? item.type.toLowerCase() : item.type;
                return (
                <div key={i} className="flex items-center gap-3 rounded-[24px] bg-card p-3 shadow-sm ring-1 ring-border/70">
                  <div className={`grid h-12 w-12 shrink-0 place-items-center rounded-[18px] ${type === "in" ? "bg-emerald-500/10 text-emerald-600" : type === "out" ? "bg-orange-500/10 text-orange-600" : "bg-blue-500/10 text-blue-600"}`}>
                    {type === "in" ? <ArrowDownToLine className="h-6 w-6" /> : type === "out" ? <ArrowUpFromLine className="h-6 w-6" /> : <ClipboardCheck className="h-6 w-6" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-bold">{title}</p>
                    <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                      <span>{time}</span><span className="h-1 w-1 rounded-full bg-border" /><span>{count}</span>
                    </div>
                  </div>
                  <p className={`text-sm font-extrabold ${type === "in" ? "text-emerald-500" : type === "out" ? "text-foreground" : "text-muted-foreground"}`}>{price}</p>
                </div>
              )})}
            </div>
          </div>
        ))}
      </div>
    </motion.div>
  );
}

// ── AppShell (layout wrapper) ─────────────────────────────────────────────────

const TABS = [
  { icon: Boxes,      label: "总览", path: "/" },
  { icon: ShoppingBag,label: "商品", path: "/manage" },
  { icon: QrCode,     label: "扫码", path: "/scan" },
  { icon: BarChart3,  label: "统计", path: "/stats" },
  { icon: Archive,    label: "记录", path: "/history" },
];

function AppShell() {
  const navigate = useNavigate();
  const location = useLocation();

  const activeIndex = TABS.findIndex(t =>
    t.path === "/" ? location.pathname === "/" : location.pathname.startsWith(t.path)
  );

  return (
    <main
      className="min-h-screen px-4 py-6 text-foreground"
      style={{ background: "radial-gradient(circle at 8% -2%, rgba(20,184,166,0.30), transparent 30%), radial-gradient(circle at 96% 10%, rgba(124,58,237,0.26), transparent 32%), radial-gradient(circle at 50% 95%, rgba(20,184,166,0.14), transparent 28%), linear-gradient(180deg, #eef3fb 0%, #e5ecf5 100%)" }}
    >
      <section
        data-testid="app-shell"
        className="relative isolate mx-auto flex h-[880px] w-full max-w-[420px] flex-col overflow-hidden border bg-background text-foreground backdrop-blur-2xl"
        style={{ borderRadius: 38, borderColor: "rgba(255,255,255,0.72)", boxShadow: "0 30px 100px rgba(15,23,42,0.22), 0 0 0 1px rgba(20,184,166,0.18), 0 2px 0 rgba(255,255,255,0.5) inset" }}
      >
        {/* Top capsule */}
        <div className="z-30 shrink-0 bg-background/70 pb-1 pt-3 backdrop-blur-md">
          <div className="mx-auto h-1.5 w-20 rounded-full bg-foreground/15" />
        </div>

        {/* Content area */}
        <div className="relative min-h-0 flex-1 overflow-hidden bg-background">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0.96 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.08, ease: "easeOut" }}
            className="relative h-full min-h-0 bg-background"
          >
            <Outlet />
          </motion.div>
        </div>

        {/* Bottom nav */}
        <nav
          data-testid="bottom-nav"
          className="absolute bottom-[max(1.5rem,env(safe-area-inset-bottom))] left-1/2 z-40 grid w-[calc(100%-48px)] -translate-x-1/2 grid-cols-5 border bg-background/80 p-2 backdrop-blur-2xl"
          style={{ borderRadius: 24, borderColor: "rgba(255,255,255,0.7)", boxShadow: "0 16px 50px rgba(15,23,42,0.18), 0 0 0 1px rgba(20,184,166,0.12)" }}
        >
          {TABS.map((tab, i) => {
            const Icon = tab.icon;
            const isActive = activeIndex === i;
            return (
              <button
                key={i}
                onClick={() => navigate(tab.path)}
                className={`relative flex h-14 flex-col items-center justify-center gap-1 rounded-2xl ${isActive ? "text-primary" : "text-muted-foreground hover:text-foreground"}`}
              >
                {isActive && (
                  <motion.div layoutId="nav-bg" className="absolute inset-0 rounded-2xl bg-primary/10" style={{ boxShadow: "0 0 18px rgba(15,159,143,0.2)" }} />
                )}
                <Icon className={`relative z-10 h-5 w-5 transition-transform ${isActive ? "scale-110" : ""}`} />
                <span className="relative z-10 text-[10px] font-bold">{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </section>
    </main>
  );
}

// ── Router ────────────────────────────────────────────────────────────────────

const router = createBrowserRouter([
  {
    path: "/",
    Component: AppShell,
    children: [
      { index: true,                                                     Component: HomeTab },
      { path: "manage",                                                  Component: ManageTab },
      { path: "manage/categories",                                       Component: CategoryListPage },
      { path: "manage/categories/apple-parts",                           Component: ApplePartsListPage },
      { path: "manage/categories/apple-parts/:modelId",                  Component: ApplePartsDetailPage },
      { path: "manage/categories/screen",                                Component: ScreenListPage },
      { path: "manage/categories/screen/:subId",                         Component: ScreenSubCatPage },
      { path: "manage/categories/screen/:subId/:modelId",                Component: ScreenDataPage },
      { path: "manage/categories/battery",                               Component: BatteryListPage },
      { path: "manage/categories/battery/:subId",                        Component: BatterySubCatPage },
      { path: "manage/categories/battery/:subId/:modelId",               Component: BatteryDataPage },
      { path: "manage/categories/back-cover",                            Component: BackCoverBrandsPage },
      { path: "manage/categories/back-cover/:brandId",                   Component: BackCoverModelsPage },
      { path: "manage/categories/back-cover/:brandId/:modelId",          Component: BackCoverColorsPage },
      { path: "manage/categories/all-models",                            Component: AllModelsListPage },
      { path: "manage/categories/all-models/:modelId",                   Component: AllModelsDetailPage },
      { path: "scan",                                                    Component: ScanTab },
      { path: "stats",                                                   Component: StatsTab },
      { path: "history",                                                 Component: HistoryTab },
    ],
  },
]);

export default function App() {
  return (
    <AppDataProvider>
      <RouterProvider router={router} />
    </AppDataProvider>
  );
}
