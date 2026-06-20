import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

const genId = () => Math.random().toString(36).slice(2, 9);

// ─── Constants ────────────────────────────────────────────────────────────────

export const APPLE_PARTS_ACCESSORIES = [
  "喇叭", "拆机尾插", "拆机小头", "拆机大头", "指纹", "听筒",
  "听筒排线", "无线充", "马达", "开机拆", "音量拆", "WiFi天线", "闪光灯排线", "蓝牙线",
];

export const ALL_MODEL_SUBTYPES = [
  "小花喇叭", "八公喇叭", "小花尾插", "八公尾插", "小花住排", "八公住排",
  "小花小头", "八公小头", "小花大头", "八公大头", "指纹", "尾插口",
];

export const APPLE_BATTERY_SPECS = ["标容", "高容", "德赛", "仿原电芯高容"];

export const SCREEN_SUBCATS = [
  { id: "huawei",        name: "华为",              dataType: "simple" },
  { id: "oppo",          name: "OPPO",              dataType: "simple" },
  { id: "vivo",          name: "VIVO",              dataType: "simple" },
  { id: "xiaomi",        name: "小米",              dataType: "simple" },
  { id: "apple",         name: "苹果",              dataType: "simple" },
  { id: "apple-camera",  name: "苹果拆机摄像头",    dataType: "camera" },
  { id: "apple-plug",    name: "苹果拆机尾插",      dataType: "plug" },
  { id: "apple-battery", name: "苹果电池",          dataType: "price-stock" },
  { id: "high-cap",      name: "高容电芯",          dataType: "price-stock" },
  { id: "super-cap",     name: "苹果超容跑诊断电池", dataType: "price-stock" },
  { id: "touch-glue",    name: "苹果触摸干胶",      dataType: "price-stock" },
  { id: "tablet-touch",  name: "苹果平板触摸",      dataType: "price-stock" },
  { id: "glass-frame",   name: "苹果玻璃/拆机中框", dataType: "glass-frame" },
  { id: "bracket-glass", name: "苹果带支架玻璃",    dataType: "bracket-glass" },
  { id: "four-hero",     name: "苹果四杰盖板",      dataType: "four-hero" },
] as const;

export const BATTERY_SUBCATS = [
  { id: "huawei-original", name: "华为系列全新全原客服电池", dataType: "price-stock" },
  { id: "foldable-all",    name: "全系列折叠屏电池",         dataType: "nested-models" },
  { id: "samsung",         name: "三星原电",                 dataType: "nested-models" },
  { id: "foldable-flex",   name: "折叠屏排线",               dataType: "price-stock" },
  { id: "apple",           name: "苹果",                     dataType: "apple-specs" },
  { id: "apple-tablet",    name: "苹果平板",                 dataType: "with-note" },
  { id: "oneplus",         name: "一加",                     dataType: "price-stock" },
  { id: "huawei-tablet",   name: "华为平板电池",             dataType: "price-stock" },
  { id: "xiaomi-tablet",   name: "小米平板电池",             dataType: "price-stock" },
  { id: "universal",       name: "国产万能电芯",             dataType: "special" },
  { id: "oppo",            name: "OPPO",                     dataType: "price-stock" },
  { id: "huawei",          name: "华为",                     dataType: "price-stock" },
  { id: "vivo",            name: "VIVO",                     dataType: "price-stock" },
  { id: "xiaomi",          name: "小米",                     dataType: "price-stock" },
] as const;

// ─── Types ────────────────────────────────────────────────────────────────────

export interface AppModel { id: string; name: string }

export interface ApplePartModel extends AppModel {
  stock: Record<string, number>;
}

export interface ScreenModel extends AppModel {
  data: Record<string, string>;
}

export interface BatteryModel extends AppModel {
  data: Record<string, string>;
  subModels?: AppModel[];  // for nested-models type
}

export interface BackCoverColor extends AppModel { price: string }
export interface BackCoverModel extends AppModel { colors: BackCoverColor[] }
export interface BackCoverBrand extends AppModel { models: BackCoverModel[] }

export interface PhoneModelItem extends AppModel {
  stock: Record<string, number>;
}

export interface TopCategory extends AppModel {
  type: "apple-parts" | "screen" | "battery" | "back-cover" | "all-models" | "custom";
  count?: string;
}

interface AppDataState {
  categories: TopCategory[];
  appleParts: ApplePartModel[];
  screen: Record<string, ScreenModel[]>;
  battery: Record<string, BatteryModel[]>;
  backCover: BackCoverBrand[];
  allModels: PhoneModelItem[];
}

interface AppDataContext extends AppDataState {
  // Top-level categories
  addCategory: (name: string) => void;
  renameCategory: (id: string, name: string) => void;
  removeCategory: (id: string) => void;
  reorderCategories: (newList: TopCategory[]) => void;
  // Apple parts models
  addAppleModel: (name: string) => void;
  removeAppleModel: (id: string) => void;
  renameAppleModel: (id: string, name: string) => void;
  reorderAppleModels: (list: ApplePartModel[]) => void;
  updateAppleStock: (modelId: string, part: string, qty: number) => void;
  // Screen models
  addScreenModel: (subId: string, name: string) => void;
  removeScreenModel: (subId: string, modelId: string) => void;
  renameScreenModel: (subId: string, modelId: string, name: string) => void;
  reorderScreenModels: (subId: string, list: ScreenModel[]) => void;
  updateScreenData: (subId: string, modelId: string, data: Record<string, string>) => void;
  // Battery models
  addBatteryModel: (subId: string, name: string) => void;
  removeBatteryModel: (subId: string, modelId: string) => void;
  renameBatteryModel: (subId: string, modelId: string, name: string) => void;
  reorderBatteryModels: (subId: string, list: BatteryModel[]) => void;
  updateBatteryData: (subId: string, modelId: string, data: Record<string, string>) => void;
  addBatterySubModel: (subId: string, modelId: string, name: string) => void;
  removeBatterySubModel: (subId: string, modelId: string, subModelId: string) => void;
  renameBatterySubModel: (subId: string, modelId: string, subModelId: string, name: string) => void;
  reorderBatterySubModels: (subId: string, modelId: string, list: AppModel[]) => void;
  // Back cover
  addBackBrand: (name: string) => void;
  removeBackBrand: (id: string) => void;
  renameBackBrand: (id: string, name: string) => void;
  reorderBackBrands: (list: BackCoverBrand[]) => void;
  addBackModel: (brandId: string, name: string) => void;
  removeBackModel: (brandId: string, modelId: string) => void;
  renameBackModel: (brandId: string, modelId: string, name: string) => void;
  reorderBackModels: (brandId: string, list: BackCoverModel[]) => void;
  addBackColor: (brandId: string, modelId: string, name: string, price: string) => void;
  removeBackColor: (brandId: string, modelId: string, colorId: string) => void;
  updateBackColor: (brandId: string, modelId: string, colorId: string, name: string, price: string) => void;
  reorderBackColors: (brandId: string, modelId: string, list: BackCoverColor[]) => void;
  // All models
  addPhoneModel: (name: string) => void;
  removePhoneModel: (id: string) => void;
  renamePhoneModel: (id: string, name: string) => void;
  reorderPhoneModels: (list: PhoneModelItem[]) => void;
  updatePhoneStock: (modelId: string, subType: string, qty: number) => void;
}

// ─── Initial Data ─────────────────────────────────────────────────────────────

const INITIAL_SCREEN: Record<string, ScreenModel[]> = {};
SCREEN_SUBCATS.forEach(s => { INITIAL_SCREEN[s.id] = []; });

const INITIAL_BATTERY: Record<string, BatteryModel[]> = {};
BATTERY_SUBCATS.forEach(s => { INITIAL_BATTERY[s.id] = []; });

const INITIAL_STATE: AppDataState = {
  categories: [
    { id: "apple-parts",  name: "南方科技苹果小件报价",       type: "apple-parts" },
    { id: "screen",       name: "石家庄南方科技屏幕报价",     type: "screen",      count: "15个子分类" },
    { id: "battery",      name: "石家庄南方科技电池报价",     type: "battery",     count: "15个子分类" },
    { id: "back-cover",   name: "全新全原后壳报价",           type: "back-cover" },
    { id: "all-models",   name: "所有手机型号",               type: "all-models" },
  ],
  appleParts: [],
  screen: INITIAL_SCREEN,
  battery: INITIAL_BATTERY,
  backCover: [],
  allModels: [],
};

// ─── Context ──────────────────────────────────────────────────────────────────

const Ctx = createContext<AppDataContext | null>(null);

export function useAppData() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAppData must be used within AppDataProvider");
  return ctx;
}

const STORAGE_KEY = "phone-accessory-inventory-state-v1";
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://127.0.0.1:4000";

type ApiCategory = {
  id: string;
  name: string;
  type: string;
  sortOrder: number;
  _count?: {
    nodes: number;
    skus: number;
  };
};

const KNOWN_CATEGORY_TYPES = new Set<TopCategory["type"]>([
  "apple-parts",
  "screen",
  "battery",
  "back-cover",
  "all-models",
  "custom",
]);

function toTopCategory(category: ApiCategory): TopCategory {
  const type = KNOWN_CATEGORY_TYPES.has(category.type as TopCategory["type"])
    ? category.type as TopCategory["type"]
    : "custom";
  const count = category._count
    ? `${category._count.nodes + category._count.skus} 项`
    : undefined;

  return {
    id: category.id,
    name: category.name,
    type,
    count: count === "0 项" ? undefined : count,
  };
}

async function apiJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message ?? body?.error ?? `API request failed: ${response.status}`);
  }

  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

function loadInitialState(): AppDataState {
  if (typeof window === "undefined") return INITIAL_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_STATE;
    const saved = JSON.parse(raw) as Partial<AppDataState>;
    return {
      ...INITIAL_STATE,
      ...saved,
      screen: { ...INITIAL_SCREEN, ...(saved.screen ?? {}) },
      battery: { ...INITIAL_BATTERY, ...(saved.battery ?? {}) },
      categories: saved.categories?.length ? saved.categories : INITIAL_STATE.categories,
    };
  } catch {
    return INITIAL_STATE;
  }
}

export function AppDataProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppDataState>(() => loadInitialState());

  useEffect(() => {
    let ignore = false;

    apiJson<{ data: ApiCategory[] }>("/api/categories")
      .then(({ data }) => {
        if (ignore) return;
        setState(prev => ({ ...prev, categories: data.map(toTopCategory) }));
      })
      .catch(error => {
        console.warn("Failed to load categories from API; using local data.", error);
      });

    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota/private-mode failures; in-memory state still works.
    }
  }, [state]);

  function upd(fn: (s: AppDataState) => AppDataState) {
    setState(prev => fn(prev));
  }

  const clean = (name: string) => name.trim();
  const hasName = <T extends AppModel>(list: T[], name: string, exceptId?: string) =>
    list.some(item => item.id !== exceptId && item.name.trim().toLowerCase() === clean(name).toLowerCase());
  const hasStock = (stock: Record<string, number>) => Object.values(stock).some(v => Number(v) > 0);
  const hasData = (data: Record<string, string>) => Object.values(data).some(v => String(v ?? "").trim() !== "" && String(v) !== "0");
  const categoryHasAssociations = (s: AppDataState, id: string) => {
    const category = s.categories.find(item => item.id === id);
    if (category?.type !== "custom") return true;
    if (category?.type === "apple-parts") return s.appleParts.length > 0;
    if (category?.type === "screen") return Object.values(s.screen).some(list => list.length > 0);
    if (category?.type === "battery") return Object.values(s.battery).some(list => list.length > 0);
    if (category?.type === "back-cover") return s.backCover.length > 0;
    if (category?.type === "all-models") return s.allModels.length > 0;
    return false;
  };

  const value: AppDataContext = {
    ...state,

    // ── Top-level categories ────────────────────────────────────────────────
    addCategory: async (name) => {
      const trimmed = clean(name);
      if (!trimmed || hasName(state.categories, trimmed)) return;

      try {
        const { data } = await apiJson<{ data: ApiCategory }>("/api/categories", {
          method: "POST",
          body: JSON.stringify({
            name: trimmed,
            type: `custom-${Date.now().toString(36)}`,
            sortOrder: state.categories.length,
          }),
        });
        upd(s => ({ ...s, categories: [...s.categories, toTopCategory(data)] }));
      } catch (error) {
        console.warn("Failed to create category through API; using local fallback.", error);
        upd(s => !hasName(s.categories, trimmed) ? ({ ...s, categories: [...s.categories, { id: genId(), name: trimmed, type: "custom" }] }) : s);
      }
    },
    renameCategory: async (id, name) => {
      const trimmed = clean(name);
      if (!trimmed || hasName(state.categories, trimmed, id)) return;

      try {
        const { data } = await apiJson<{ data: ApiCategory }>(`/api/categories/${id}`, {
          method: "PATCH",
          body: JSON.stringify({ name: trimmed }),
        });
        upd(s => ({ ...s, categories: s.categories.map(c => c.id === id ? toTopCategory(data) : c) }));
      } catch (error) {
        console.warn("Failed to rename category through API; using local fallback.", error);
        upd(s => !hasName(s.categories, trimmed, id) ? ({ ...s, categories: s.categories.map(c => c.id === id ? { ...c, name: trimmed } : c) }) : s);
      }
    },
    removeCategory: async (id) => {
      if (categoryHasAssociations(state, id)) return;

      try {
        await apiJson<void>(`/api/categories/${id}`, { method: "DELETE" });
        upd(s => ({ ...s, categories: s.categories.filter(c => c.id !== id) }));
      } catch (error) {
        console.warn("Failed to delete category through API; using local fallback.", error);
        upd(s => categoryHasAssociations(s, id) ? s : ({ ...s, categories: s.categories.filter(c => c.id !== id) }));
      }
    },
    reorderCategories: async (list) => {
      upd(s => ({ ...s, categories: list }));

      try {
        await apiJson<{ data: { ids: string[] } }>("/api/categories/-/reorder", {
          method: "PATCH",
          body: JSON.stringify({ ids: list.map(item => item.id) }),
        });
      } catch (error) {
        console.warn("Failed to persist category order through API.", error);
      }
    },

    // ── Apple parts ─────────────────────────────────────────────────────────
    addAppleModel: (name) =>
      upd(s => clean(name) && !hasName(s.appleParts, name) ? ({
        ...s,
        appleParts: [...s.appleParts, { id: genId(), name: clean(name), stock: {} }],
      }) : s),
    removeAppleModel: (id) =>
      upd(s => ({ ...s, appleParts: s.appleParts.filter(m => m.id !== id || hasStock(m.stock)) })),
    renameAppleModel: (id, name) =>
      upd(s => clean(name) && !hasName(s.appleParts, name, id) ? ({ ...s, appleParts: s.appleParts.map(m => m.id === id ? { ...m, name: clean(name) } : m) }) : s),
    reorderAppleModels: (list) => upd(s => ({ ...s, appleParts: list })),
    updateAppleStock: (modelId, part, qty) =>
      upd(s => ({
        ...s,
        appleParts: s.appleParts.map(m =>
          m.id === modelId ? { ...m, stock: { ...m.stock, [part]: qty } } : m
        ),
      })),

    // ── Screen ──────────────────────────────────────────────────────────────
    addScreenModel: (subId, name) =>
      upd(s => clean(name) && !hasName(s.screen[subId] ?? [], name) ? ({
        ...s,
        screen: {
          ...s.screen,
          [subId]: [...(s.screen[subId] ?? []), { id: genId(), name: clean(name), data: {} }],
        },
      }) : s),
    removeScreenModel: (subId, modelId) =>
      upd(s => ({
        ...s,
        screen: {
          ...s.screen,
          [subId]: s.screen[subId]?.filter(m => m.id !== modelId || hasData(m.data)) ?? [],
        },
      })),
    renameScreenModel: (subId, modelId, name) =>
      upd(s => clean(name) && !hasName(s.screen[subId] ?? [], name, modelId) ? ({ ...s, screen: { ...s.screen, [subId]: s.screen[subId]?.map(m => m.id === modelId ? { ...m, name: clean(name) } : m) ?? [] } }) : s),
    reorderScreenModels: (subId, list) =>
      upd(s => ({ ...s, screen: { ...s.screen, [subId]: list } })),
    updateScreenData: (subId, modelId, data) =>
      upd(s => ({
        ...s,
        screen: {
          ...s.screen,
          [subId]: s.screen[subId]?.map(m => m.id === modelId ? { ...m, data } : m) ?? [],
        },
      })),

    // ── Battery ─────────────────────────────────────────────────────────────
    addBatteryModel: (subId, name) =>
      upd(s => clean(name) && !hasName(s.battery[subId] ?? [], name) ? ({
        ...s,
        battery: {
          ...s.battery,
          [subId]: [...(s.battery[subId] ?? []), { id: genId(), name: clean(name), data: {} }],
        },
      }) : s),
    removeBatteryModel: (subId, modelId) =>
      upd(s => ({
        ...s,
        battery: {
          ...s.battery,
          [subId]: s.battery[subId]?.filter(m => m.id !== modelId || hasData(m.data) || (m.subModels?.length ?? 0) > 0) ?? [],
        },
      })),
    renameBatteryModel: (subId, modelId, name) =>
      upd(s => clean(name) && !hasName(s.battery[subId] ?? [], name, modelId) ? ({ ...s, battery: { ...s.battery, [subId]: s.battery[subId]?.map(m => m.id === modelId ? { ...m, name: clean(name) } : m) ?? [] } }) : s),
    reorderBatteryModels: (subId, list) =>
      upd(s => ({ ...s, battery: { ...s.battery, [subId]: list } })),
    updateBatteryData: (subId, modelId, data) =>
      upd(s => ({
        ...s,
        battery: {
          ...s.battery,
          [subId]: s.battery[subId]?.map(m => m.id === modelId ? { ...m, data } : m) ?? [],
        },
      })),
    addBatterySubModel: (subId, modelId, name) =>
      upd(s => ({
        ...s,
        battery: {
          ...s.battery,
          [subId]: s.battery[subId]?.map(m =>
            m.id === modelId
              ? (clean(name) && !hasName(m.subModels ?? [], name) ? { ...m, subModels: [...(m.subModels ?? []), { id: genId(), name: clean(name) }] } : m)
              : m
          ) ?? [],
        },
      })),
    removeBatterySubModel: (subId, modelId, subModelId) =>
      upd(s => ({
        ...s,
        battery: {
          ...s.battery,
          [subId]: s.battery[subId]?.map(m =>
            m.id === modelId
              ? { ...m, subModels: (m.subModels ?? []).filter(sm => sm.id !== subModelId) }
              : m
          ) ?? [],
        },
      })),
    renameBatterySubModel: (subId, modelId, subModelId, name) =>
      upd(s => ({ ...s, battery: { ...s.battery, [subId]: s.battery[subId]?.map(m => m.id === modelId && clean(name) && !hasName(m.subModels ?? [], name, subModelId) ? { ...m, subModels: (m.subModels ?? []).map(sm => sm.id === subModelId ? { ...sm, name: clean(name) } : sm) } : m) ?? [] } })),
    reorderBatterySubModels: (subId, modelId, list) =>
      upd(s => ({
        ...s,
        battery: {
          ...s.battery,
          [subId]: s.battery[subId]?.map(m =>
            m.id === modelId ? { ...m, subModels: list } : m
          ) ?? [],
        },
      })),

    // ── Back cover ──────────────────────────────────────────────────────────
    addBackBrand: (name) =>
      upd(s => clean(name) && !hasName(s.backCover, name) ? ({ ...s, backCover: [...s.backCover, { id: genId(), name: clean(name), models: [] }] }) : s),
    removeBackBrand: (id) =>
      upd(s => ({ ...s, backCover: s.backCover.filter(b => b.id !== id || b.models.length > 0) })),
    renameBackBrand: (id, name) =>
      upd(s => clean(name) && !hasName(s.backCover, name, id) ? ({ ...s, backCover: s.backCover.map(b => b.id === id ? { ...b, name: clean(name) } : b) }) : s),
    reorderBackBrands: (list) => upd(s => ({ ...s, backCover: list })),
    addBackModel: (brandId, name) =>
      upd(s => ({
        ...s,
        backCover: s.backCover.map(b =>
          b.id === brandId ? (clean(name) && !hasName(b.models, name) ? { ...b, models: [...b.models, { id: genId(), name: clean(name), colors: [] }] } : b) : b
        ),
      })),
    removeBackModel: (brandId, modelId) =>
      upd(s => ({
        ...s,
        backCover: s.backCover.map(b =>
          b.id === brandId ? { ...b, models: b.models.filter(m => m.id !== modelId || m.colors.length > 0) } : b
        ),
      })),
    renameBackModel: (brandId, modelId, name) =>
      upd(s => ({ ...s, backCover: s.backCover.map(b => b.id === brandId && clean(name) && !hasName(b.models, name, modelId) ? { ...b, models: b.models.map(m => m.id === modelId ? { ...m, name: clean(name) } : m) } : b) })),
    reorderBackModels: (brandId, list) =>
      upd(s => ({
        ...s,
        backCover: s.backCover.map(b => b.id === brandId ? { ...b, models: list } : b),
      })),
    addBackColor: (brandId, modelId, name, price) =>
      upd(s => ({
        ...s,
        backCover: s.backCover.map(b =>
          b.id !== brandId ? b : {
            ...b, models: b.models.map(m =>
              m.id !== modelId ? m : {
                ...m, colors: clean(name) && !hasName(m.colors, name) ? [...m.colors, { id: genId(), name: clean(name), price }] : m.colors,
              }
            ),
          }
        ),
      })),
    removeBackColor: (brandId, modelId, colorId) =>
      upd(s => ({
        ...s,
        backCover: s.backCover.map(b =>
          b.id !== brandId ? b : {
            ...b, models: b.models.map(m =>
              m.id !== modelId ? m : {
                ...m, colors: m.colors.filter(c => c.id !== colorId),
              }
            ),
          }
        ),
      })),
    updateBackColor: (brandId, modelId, colorId, name, price) =>
      upd(s => ({
        ...s,
        backCover: s.backCover.map(b =>
          b.id !== brandId ? b : {
            ...b, models: b.models.map(m =>
              m.id !== modelId ? m : {
                ...m, colors: m.colors.map(c => c.id === colorId ? { ...c, name, price } : c),
              }
            ),
          }
        ),
      })),
    reorderBackColors: (brandId, modelId, list) =>
      upd(s => ({
        ...s,
        backCover: s.backCover.map(b =>
          b.id !== brandId ? b : {
            ...b, models: b.models.map(m =>
              m.id !== modelId ? m : { ...m, colors: list }
            ),
          }
        ),
      })),

    // ── All models ──────────────────────────────────────────────────────────
    addPhoneModel: (name) =>
      upd(s => clean(name) && !hasName(s.allModels, name) ? ({ ...s, allModels: [...s.allModels, { id: genId(), name: clean(name), stock: {} }] }) : s),
    removePhoneModel: (id) =>
      upd(s => ({ ...s, allModels: s.allModels.filter(m => m.id !== id || hasStock(m.stock)) })),
    renamePhoneModel: (id, name) =>
      upd(s => clean(name) && !hasName(s.allModels, name, id) ? ({ ...s, allModels: s.allModels.map(m => m.id === id ? { ...m, name: clean(name) } : m) }) : s),
    reorderPhoneModels: (list) => upd(s => ({ ...s, allModels: list })),
    updatePhoneStock: (modelId, subType, qty) =>
      upd(s => ({
        ...s,
        allModels: s.allModels.map(m =>
          m.id === modelId ? { ...m, stock: { ...m.stock, [subType]: qty } } : m
        ),
      })),
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
