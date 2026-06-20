import { useState } from "react";
import { useNavigate, useParams } from "react-router";
import { motion } from "motion/react";
import { ChevronLeft, ChevronRight, Monitor } from "lucide-react";
import { useAppData, SCREEN_SUBCATS } from "../../context";
import { ManagedList, AddNameSheet } from "../shared/ManagedList";

// ─── 15 Sub-categories list ────────────────────────────────────────────────

export function ScreenListPage() {
  const navigate = useNavigate();
  const { screen } = useAppData();

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="h-full overflow-y-auto px-5 pb-[calc(env(safe-area-inset-bottom)+8rem)] [scrollbar-width:none]"
    >
      <header className="sticky top-0 z-20 -mx-5 bg-background/85 px-5 pb-3 pt-3 backdrop-blur-2xl">
        <button
          onClick={() => navigate("/manage/categories")}
          className="-ml-1 mb-1 flex items-center gap-1 text-sm font-bold text-primary active:opacity-70"
        >
          <ChevronLeft className="h-4 w-4" /> 分类管理
        </button>
        <h1 className="text-[28px] font-extrabold leading-tight tracking-[-0.04em]">
          石家庄南方科技屏幕报价
        </h1>
        <p className="mt-1 text-sm font-semibold text-muted-foreground">15 个子分类</p>
      </header>

      <section className="mt-4 overflow-hidden rounded-[26px] bg-card shadow-sm ring-1 ring-border/70">
        {SCREEN_SUBCATS.map((sub, i) => {
          const count = screen[sub.id]?.length ?? 0;
          return (
            <button
              key={sub.id}
              onClick={() => navigate(`/manage/categories/screen/${sub.id}`)}
              className={`flex w-full items-center gap-3 px-4 py-4 text-left transition active:bg-muted/60 ${i < SCREEN_SUBCATS.length - 1 ? "border-b border-border/50" : ""}`}
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-cyan-500/10">
                <Monitor className="h-4 w-4 text-cyan-600" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold">{sub.name}</p>
                <p className="text-xs text-muted-foreground">{count} 个型号</p>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground/50" />
            </button>
          );
        })}
      </section>
    </motion.div>
  );
}

// ─── Sub-category model list ────────────────────────────────────────────────

export function ScreenSubCatPage() {
  const navigate = useNavigate();
  const { subId } = useParams<{ subId: string }>();
  const { screen, addScreenModel, removeScreenModel, renameScreenModel, reorderScreenModels } = useAppData();
  const [addOpen, setAddOpen] = useState(false);

  const sub = SCREEN_SUBCATS.find(s => s.id === subId);
  if (!sub) return <div className="p-10 text-center text-muted-foreground">子分类不存在</div>;

  const models = screen[sub.id] ?? [];

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="relative h-full overflow-y-auto px-5 pb-[calc(env(safe-area-inset-bottom)+8rem)] [scrollbar-width:none]"
    >
      <header className="sticky top-0 z-20 -mx-5 bg-background/85 px-5 pb-3 pt-3 backdrop-blur-2xl">
        <button
          onClick={() => navigate("/manage/categories/screen")}
          className="-ml-1 mb-1 flex items-center gap-1 text-sm font-bold text-primary active:opacity-70"
        >
          <ChevronLeft className="h-4 w-4" /> 石家庄南方科技屏幕报价
        </button>
        <h1 className="text-[28px] font-extrabold leading-tight tracking-[-0.04em]">{sub.name}</h1>
        <p className="mt-1 text-sm font-semibold text-muted-foreground">{models.length} 个型号</p>
      </header>

      <div className="mt-4">
        <ManagedList
          items={models}
          onReorder={list => reorderScreenModels(sub.id, list)}
          onDelete={id => removeScreenModel(sub.id, id)}
          onRename={(id, name) => renameScreenModel(sub.id, id, name)}
          onAdd={() => setAddOpen(true)}
          onTap={item => navigate(`/manage/categories/screen/${sub.id}/${item.id}`)}
          emptyMessage="暂无型号，立即添加第一个型号吧"
          emptyIcon={<Monitor className="h-9 w-9 text-primary" />}
        />
      </div>

      <AddNameSheet
        open={addOpen}
        title="添加型号"
        placeholder="例如：华为 Mate 60 Pro"
        onSubmit={name => { addScreenModel(sub.id, name); setAddOpen(false); }}
        onCancel={() => setAddOpen(false)}
      />
    </motion.div>
  );
}

// ─── Data management page (varies by subcat dataType) ─────────────────────

export function ScreenDataPage() {
  const navigate = useNavigate();
  const { subId, modelId } = useParams<{ subId: string; modelId: string }>();
  const { screen, updateScreenData } = useAppData();

  const sub = SCREEN_SUBCATS.find(s => s.id === subId);
  const model = screen[subId ?? ""]?.find(m => m.id === modelId);

  if (!sub || !model) return <div className="p-10 text-center text-muted-foreground">数据不存在</div>;

  const [data, setData] = useState<Record<string, string>>({ ...model.data });
  const [saved, setSaved] = useState(false);

  function setField(key: string, val: string) {
    setData(p => ({ ...p, [key]: val }));
  }

  function save() {
    updateScreenData(sub.id, model.id, data);
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
  }

  // Build fields based on dataType
  const fields = buildScreenFields(sub.dataType as string);

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="h-full overflow-y-auto px-5 pb-32 [scrollbar-width:none]"
    >
      <header className="sticky top-0 z-20 -mx-5 bg-background/85 px-5 pb-3 pt-3 backdrop-blur-2xl">
        <button
          onClick={() => navigate(`/manage/categories/screen/${subId}`)}
          className="-ml-1 mb-1 flex items-center gap-1 text-sm font-bold text-primary active:opacity-70"
        >
          <ChevronLeft className="h-4 w-4" /> {sub.name}
        </button>
        <h1 className="text-[28px] font-extrabold leading-tight tracking-[-0.04em]">数据管理</h1>
        <p className="mt-1 text-sm font-semibold text-muted-foreground">{model.name}</p>
      </header>

      <section className="mt-4 space-y-3">
        {fields.map(group => (
          <div key={group.groupLabel ?? group.rows[0]?.key} className="overflow-hidden rounded-[24px] bg-card shadow-sm ring-1 ring-border/70">
            {group.groupLabel && (
              <div className="border-b border-border/50 px-4 py-3">
                <p className="text-xs font-black uppercase tracking-wider text-muted-foreground">{group.groupLabel}</p>
              </div>
            )}
            {group.rows.map((row, ri) => (
              <div
                key={row.key}
                className={`flex items-center gap-3 px-4 py-3.5 ${ri < group.rows.length - 1 ? "border-b border-border/50" : ""}`}
              >
                <span className="flex-1 text-sm font-bold">{row.label}</span>
                <input
                  type={row.type === "price" ? "text" : "number"}
                  min={row.type === "stock" ? 0 : undefined}
                  value={data[row.key] ?? ""}
                  onChange={e => setField(row.key, e.target.value)}
                  placeholder={row.placeholder ?? (row.type === "price" ? "报价" : "0")}
                  className="w-28 rounded-xl bg-muted px-3 py-2 text-right text-sm font-bold outline-none focus:ring-2 focus:ring-primary"
                />
                <span className="w-6 text-xs text-muted-foreground">{row.type === "price" ? "元" : "件"}</span>
              </div>
            ))}
          </div>
        ))}
      </section>

      <div className="mt-6">
        <button
          onClick={save}
          className="w-full rounded-2xl bg-primary py-4 font-bold text-primary-foreground shadow-[0_8px_24px_rgba(15,159,143,0.35)] transition active:scale-[0.98]"
        >
          {saved ? "✓ 已保存" : "保存配件信息"}
        </button>
      </div>
    </motion.div>
  );
}

// ─── Field configs per dataType ────────────────────────────────────────────

interface FieldRow { key: string; label: string; type: "price" | "stock"; placeholder?: string }
interface FieldGroup { groupLabel?: string; rows: FieldRow[] }

function buildScreenFields(dataType: string): FieldGroup[] {
  switch (dataType) {
    case "simple":
      return [{ rows: [
        { key: "stock", label: "库存", type: "stock" },
        { key: "hezidou", label: "禾之豆", type: "stock" },
      ]}];
    case "camera":
      return [
        { groupLabel: "大头", rows: [
          { key: "big-price", label: "报价", type: "price" },
          { key: "big-stock", label: "库存", type: "stock" },
        ]},
        { groupLabel: "小头", rows: [
          { key: "small-price", label: "报价", type: "price" },
          { key: "small-stock", label: "库存", type: "stock" },
        ]},
      ];
    case "plug":
      return [{ rows: [
        { key: "price", label: "拆机报价", type: "price" },
        { key: "stock", label: "库存", type: "stock" },
      ]}];
    case "glass-frame":
      return [
        { groupLabel: "中框", rows: [
          { key: "frame-price", label: "报价", type: "price" },
          { key: "frame-stock", label: "库存", type: "stock" },
        ]},
        { groupLabel: "玻璃", rows: [
          { key: "glass-price", label: "报价", type: "price" },
          { key: "glass-stock", label: "库存", type: "stock" },
        ]},
        { groupLabel: "冷雕", rows: [
          { key: "cold-price", label: "报价", type: "price" },
          { key: "cold-stock", label: "库存", type: "stock" },
        ]},
      ];
    case "bracket-glass":
      return [
        { groupLabel: "一体带支架", rows: [
          { key: "whole-price", label: "报价", type: "price" },
          { key: "whole-stock", label: "库存", type: "stock" },
        ]},
        { groupLabel: "分体带支架", rows: [
          { key: "split-price", label: "报价", type: "price" },
          { key: "split-stock", label: "库存", type: "stock" },
        ]},
      ];
    case "four-hero":
      return [
        { groupLabel: "四杰盖板", rows: [
          { key: "hero-price", label: "报价", type: "price" },
          { key: "hero-stock", label: "库存", type: "stock" },
        ]},
        { groupLabel: "普通盖板", rows: [
          { key: "normal-price", label: "报价", type: "price" },
          { key: "normal-stock", label: "库存", type: "stock" },
        ]},
        { groupLabel: "支架", rows: [
          { key: "bracket-price", label: "报价", type: "price" },
          { key: "bracket-stock", label: "库存", type: "stock" },
        ]},
      ];
    default: // price-stock
      return [{ rows: [
        { key: "price", label: "报价", type: "price" },
        { key: "stock", label: "库存", type: "stock" },
      ]}];
  }
}
