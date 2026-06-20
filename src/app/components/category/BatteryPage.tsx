import { useState } from "react";
import { useNavigate, useParams } from "react-router";
import { motion, AnimatePresence } from "motion/react";
import { ChevronLeft, ChevronRight, Battery } from "lucide-react";
import { useAppData, BATTERY_SUBCATS, APPLE_BATTERY_SPECS, type BatteryModel } from "../../context";
import { ManagedList, AddNameSheet } from "../shared/ManagedList";

const BATTERY_POLICY = "电池售后标准：品牌电池/万能电芯未装机永久保，装机扫码激活质保12个月，未扫码激活按电池喷码日期质保";

// ─── 15 Sub-categories list ────────────────────────────────────────────────

export function BatteryListPage() {
  const navigate = useNavigate();
  const { battery } = useAppData();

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
          石家庄南方科技电池报价
        </h1>
        <p className="mt-1 text-sm font-semibold text-muted-foreground">15 个子分类</p>
      </header>

      <section className="mt-4 overflow-hidden rounded-[26px] bg-card shadow-sm ring-1 ring-border/70">
        {BATTERY_SUBCATS.map((sub, i) => {
          const count = battery[sub.id]?.length ?? 0;
          return (
            <button
              key={sub.id}
              onClick={() => navigate(`/manage/categories/battery/${sub.id}`)}
              className={`flex w-full items-center gap-3 px-4 py-4 text-left transition active:bg-muted/60 ${i < BATTERY_SUBCATS.length - 1 ? "border-b border-border/50" : ""}`}
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-emerald-500/10">
                <Battery className="h-4 w-4 text-emerald-600" />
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

      {/* Footer policy note */}
      <div className="mt-6 rounded-[20px] bg-amber-500/10 p-4 ring-1 ring-amber-500/20">
        <p className="text-xs font-semibold leading-relaxed text-amber-700 dark:text-amber-400">
          {BATTERY_POLICY}
        </p>
      </div>
    </motion.div>
  );
}

// ─── Sub-category page (handles different dataTypes) ───────────────────────

export function BatterySubCatPage() {
  const navigate = useNavigate();
  const { subId } = useParams<{ subId: string }>();
  const { battery, addBatteryModel, removeBatteryModel, renameBatteryModel, reorderBatteryModels } = useAppData();
  const [addOpen, setAddOpen] = useState(false);

  const sub = BATTERY_SUBCATS.find(s => s.id === subId);
  if (!sub) return <div className="p-10 text-center text-muted-foreground">子分类不存在</div>;

  const models = battery[sub.id] ?? [];

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="relative h-full overflow-y-auto px-5 pb-[calc(env(safe-area-inset-bottom)+8rem)] [scrollbar-width:none]"
    >
      <header className="sticky top-0 z-20 -mx-5 bg-background/85 px-5 pb-3 pt-3 backdrop-blur-2xl">
        <button
          onClick={() => navigate("/manage/categories/battery")}
          className="-ml-1 mb-1 flex items-center gap-1 text-sm font-bold text-primary active:opacity-70"
        >
          <ChevronLeft className="h-4 w-4" /> 石家庄南方科技电池报价
        </button>
        <h1 className="text-[28px] font-extrabold leading-tight tracking-[-0.04em]">{sub.name}</h1>
        <p className="mt-1 text-sm font-semibold text-muted-foreground">{models.length} 个型号</p>
      </header>

      {/* 国产万能电芯 special note */}
      {sub.id === "universal" && (
        <div className="mt-3 rounded-[18px] bg-primary/10 px-4 py-3 ring-1 ring-primary/20">
          <p className="text-sm font-bold text-primary">万能电芯一套价格 700 带展示盒</p>
        </div>
      )}

      <div className="mt-4">
        <ManagedList
          items={models}
          onReorder={list => reorderBatteryModels(sub.id, list)}
          onDelete={id => removeBatteryModel(sub.id, id)}
          onRename={(id, name) => renameBatteryModel(sub.id, id, name)}
          onAdd={() => setAddOpen(true)}
          onTap={item => navigate(`/manage/categories/battery/${sub.id}/${item.id}`)}
          emptyMessage="暂无型号，立即添加第一个型号吧"
          emptyIcon={<Battery className="h-9 w-9 text-primary" />}
        />
      </div>

      <AddNameSheet
        open={addOpen}
        title={`添加型号`}
        placeholder="例如：iPhone 14 Pro"
        onSubmit={name => { addBatteryModel(sub.id, name); setAddOpen(false); }}
        onCancel={() => setAddOpen(false)}
      />
    </motion.div>
  );
}

// ─── Data management page ──────────────────────────────────────────────────

export function BatteryDataPage() {
  const navigate = useNavigate();
  const { subId, modelId } = useParams<{ subId: string; modelId: string }>();
  const {
    battery, updateBatteryData,
    addBatterySubModel, removeBatterySubModel, reorderBatterySubModels,
  } = useAppData();

  const sub = BATTERY_SUBCATS.find(s => s.id === subId);
  const model = battery[subId ?? ""]?.find(m => m.id === modelId);

  if (!sub || !model) return <div className="p-10 text-center text-muted-foreground">数据不存在</div>;

  const dataType = sub.dataType as string;

  // ── nested-models (折叠屏/三星原电) ──────────────────────────────────────
  if (dataType === "nested-models") {
    return <BatteryNestedModelsPage sub={sub} model={model} subId={subId!} modelId={modelId!} />;
  }

  // ── apple-specs (苹果 4 规格) ────────────────────────────────────────────
  if (dataType === "apple-specs") {
    return <BatteryAppleSpecsPage sub={sub} model={model} subId={subId!} modelId={modelId!} />;
  }

  // ── Simple price+stock (and with-note / special same fields) ────────────
  return <BatterySimplePage sub={sub} model={model} subId={subId!} modelId={modelId!} dataType={dataType} />;
}

// ── Simple price + stock ──────────────────────────────────────────────────

function BatterySimplePage({ sub, model, subId, modelId, dataType }: {
  sub: typeof BATTERY_SUBCATS[number];
  model: BatteryModel;
  subId: string; modelId: string; dataType: string;
}) {
  const navigate = useNavigate();
  const { updateBatteryData } = useAppData();
  const [data, setData] = useState<Record<string, string>>({ ...model.data });
  const [saved, setSaved] = useState(false);

  const hasNote = data.note !== undefined || dataType === "with-note";

  function save() {
    updateBatteryData(subId, modelId, data);
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
  }

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="h-full overflow-y-auto px-5 pb-32 [scrollbar-width:none]"
    >
      <header className="sticky top-0 z-20 -mx-5 bg-background/85 px-5 pb-3 pt-3 backdrop-blur-2xl">
        <button
          onClick={() => navigate(`/manage/categories/battery/${subId}`)}
          className="-ml-1 mb-1 flex items-center gap-1 text-sm font-bold text-primary active:opacity-70"
        >
          <ChevronLeft className="h-4 w-4" /> {sub.name}
        </button>
        <h1 className="text-[28px] font-extrabold leading-tight tracking-[-0.04em]">数据管理</h1>
        <p className="mt-1 text-sm font-semibold text-muted-foreground">{model.name}</p>
      </header>

      <section className="mt-4 overflow-hidden rounded-[24px] bg-card shadow-sm ring-1 ring-border/70">
        <FieldRow label="报价" fieldKey="price" unit="元" data={data} onChange={v => setData(p => ({ ...p, price: v }))} type="text" />
        <FieldRow label="库存量" fieldKey="stock" unit="件" data={data} onChange={v => setData(p => ({ ...p, stock: v }))} last={!hasNote} />
        {hasNote && (
          <div className="border-t border-border/50 px-4 py-3.5">
            <p className="mb-2 text-xs font-bold text-muted-foreground">备注（可选）</p>
            <input
              value={data.note ?? ""}
              onChange={e => setData(p => ({ ...p, note: e.target.value }))}
              placeholder="选填备注信息"
              className="w-full rounded-xl bg-muted px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
        )}
      </section>

      <div className="mt-6">
        <button onClick={save} className="w-full rounded-2xl bg-primary py-4 font-bold text-primary-foreground shadow-[0_8px_24px_rgba(15,159,143,0.35)] transition active:scale-[0.98]">
          {saved ? "✓ 已保存" : "保存配件信息"}
        </button>
      </div>
    </motion.div>
  );
}

// ── Apple 4 specs ─────────────────────────────────────────────────────────

function BatteryAppleSpecsPage({ sub, model, subId, modelId }: {
  sub: typeof BATTERY_SUBCATS[number]; model: BatteryModel; subId: string; modelId: string;
}) {
  const navigate = useNavigate();
  const { updateBatteryData } = useAppData();
  const [data, setData] = useState<Record<string, string>>({ ...model.data });
  const [saved, setSaved] = useState(false);

  function save() {
    updateBatteryData(subId, modelId, data);
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
  }

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="h-full overflow-y-auto px-5 pb-32 [scrollbar-width:none]"
    >
      <header className="sticky top-0 z-20 -mx-5 bg-background/85 px-5 pb-3 pt-3 backdrop-blur-2xl">
        <button onClick={() => navigate(`/manage/categories/battery/${subId}`)} className="-ml-1 mb-1 flex items-center gap-1 text-sm font-bold text-primary active:opacity-70">
          <ChevronLeft className="h-4 w-4" /> {sub.name}
        </button>
        <h1 className="text-[28px] font-extrabold leading-tight tracking-[-0.04em]">数据管理</h1>
        <p className="mt-1 text-sm font-semibold text-muted-foreground">{model.name}</p>
      </header>

      <section className="mt-4 space-y-3">
        {APPLE_BATTERY_SPECS.map(spec => (
          <div key={spec} className="overflow-hidden rounded-[22px] bg-card shadow-sm ring-1 ring-border/70">
            <div className="border-b border-border/50 px-4 py-2.5">
              <p className="text-xs font-black uppercase tracking-wider text-muted-foreground">{spec}</p>
            </div>
            <FieldRow label="报价" fieldKey={`${spec}-price`} unit="元" data={data} onChange={v => setData(p => ({ ...p, [`${spec}-price`]: v }))} type="text" />
            <FieldRow label="库存" fieldKey={`${spec}-stock`} unit="件" data={data} onChange={v => setData(p => ({ ...p, [`${spec}-stock`]: v }))} last />
          </div>
        ))}
      </section>

      <div className="mt-6">
        <button onClick={save} className="w-full rounded-2xl bg-primary py-4 font-bold text-primary-foreground shadow-[0_8px_24px_rgba(15,159,143,0.35)] transition active:scale-[0.98]">
          {saved ? "✓ 已保存" : "保存配件信息"}
        </button>
      </div>
    </motion.div>
  );
}

// ── Nested models (折叠屏/三星原电) ──────────────────────────────────────

function BatteryNestedModelsPage({ sub, model, subId, modelId }: {
  sub: typeof BATTERY_SUBCATS[number]; model: BatteryModel; subId: string; modelId: string;
}) {
  const navigate = useNavigate();
  const { addBatterySubModel, removeBatterySubModel, renameBatterySubModel, reorderBatterySubModels } = useAppData();
  const [addOpen, setAddOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);

  const subModels = model.subModels ?? [];

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="relative h-full overflow-y-auto px-5 pb-[calc(env(safe-area-inset-bottom)+8rem)] [scrollbar-width:none]"
    >
      <header className="sticky top-0 z-20 -mx-5 bg-background/85 px-5 pb-3 pt-3 backdrop-blur-2xl">
        <button onClick={() => navigate(`/manage/categories/battery/${subId}`)} className="-ml-1 mb-1 flex items-center gap-1 text-sm font-bold text-primary active:opacity-70">
          <ChevronLeft className="h-4 w-4" /> {sub.name}
        </button>
        <h1 className="text-[28px] font-extrabold leading-tight tracking-[-0.04em]">数据管理</h1>
        <p className="mt-1 text-sm font-semibold text-muted-foreground">{model.name} · {subModels.length} 个型号</p>
      </header>

      <div className="mt-4">
        <ManagedList
          items={subModels}
          onReorder={list => reorderBatterySubModels(subId, modelId, list)}
          onDelete={id => removeBatterySubModel(subId, modelId, id)}
          onRename={(id, name) => renameBatterySubModel(subId, modelId, id, name)}
          onAdd={() => setAddOpen(true)}
          onTap={() => {}} // future: navigate to price/stock page
          emptyMessage="暂无型号，立即添加第一个型号吧"
          emptyIcon={<Battery className="h-9 w-9 text-primary" />}
        />
      </div>

      <AddNameSheet
        open={addOpen}
        title="添加型号"
        placeholder="例如：三星 Galaxy Z Fold 5"
        onSubmit={name => { addBatterySubModel(subId, modelId, name); setAddOpen(false); }}
        onCancel={() => setAddOpen(false)}
      />
    </motion.div>
  );
}

// ── Shared field row ──────────────────────────────────────────────────────

function FieldRow({ label, fieldKey, unit, data, onChange, type = "number", last = false }: {
  label: string; fieldKey: string; unit: string;
  data: Record<string, string>;
  onChange: (v: string) => void;
  type?: string; last?: boolean;
}) {
  return (
    <div className={`flex items-center gap-3 px-4 py-3.5 ${!last ? "border-b border-border/50" : ""}`}>
      <span className="flex-1 text-sm font-bold">{label}</span>
      <input
        type={type}
        value={data[fieldKey] ?? ""}
        onChange={e => onChange(e.target.value)}
        placeholder={type === "text" ? "报价" : "0"}
        className="w-28 rounded-xl bg-muted px-3 py-2 text-right text-sm font-bold outline-none focus:ring-2 focus:ring-primary"
      />
      <span className="w-6 text-xs text-muted-foreground">{unit}</span>
    </div>
  );
}
