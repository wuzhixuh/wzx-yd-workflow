import { useState } from "react";
import { useNavigate, useParams } from "react-router";
import { motion } from "motion/react";
import { ChevronLeft, Layers } from "lucide-react";
import { useAppData, ALL_MODEL_SUBTYPES } from "../../context";
import { ManagedList, AddNameSheet } from "../shared/ManagedList";

// ─── Phone model list ─────────────────────────────────────────────────────

export function AllModelsListPage() {
  const navigate = useNavigate();
  const { allModels, addPhoneModel, removePhoneModel, renamePhoneModel, reorderPhoneModels } = useAppData();
  const [addOpen, setAddOpen] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="relative h-full overflow-y-auto px-5 pb-[calc(env(safe-area-inset-bottom)+8rem)] [scrollbar-width:none]"
    >
      <header className="sticky top-0 z-20 -mx-5 bg-background/85 px-5 pb-3 pt-3 backdrop-blur-2xl">
        <button
          onClick={() => navigate("/manage/categories")}
          className="-ml-1 mb-1 flex items-center gap-1 text-sm font-bold text-primary active:opacity-70"
        >
          <ChevronLeft className="h-4 w-4" /> 分类管理
        </button>
        <h1 className="text-[32px] font-extrabold leading-tight tracking-[-0.04em]">所有手机型号</h1>
        <p className="mt-1 text-sm font-semibold text-muted-foreground">
          {allModels.length} 个型号 · 点击管理配件子类型
        </p>
      </header>

      <div className="mt-4">
        <ManagedList
          items={allModels}
          onReorder={reorderPhoneModels}
          onDelete={removePhoneModel}
          onRename={renamePhoneModel}
          onAdd={() => setAddOpen(true)}
          onTap={item => navigate(`/manage/categories/all-models/${item.id}`)}
          emptyMessage="暂无型号，立即添加第一个型号吧"
          emptyIcon={<Layers className="h-9 w-9 text-primary" />}
          renderRight={item => {
            const filled = ALL_MODEL_SUBTYPES.filter(s => (item.stock[s] ?? 0) > 0).length;
            return (
              <span className="text-xs font-semibold text-muted-foreground">
                {filled}/{ALL_MODEL_SUBTYPES.length} 项
              </span>
            );
          }}
        />
      </div>

      <AddNameSheet
        open={addOpen}
        title="添加型号"
        placeholder="例如：iPhone 14 Pro"
        onSubmit={name => { addPhoneModel(name); setAddOpen(false); }}
        onCancel={() => setAddOpen(false)}
      />
    </motion.div>
  );
}

// ─── 12 sub-type accessories form ─────────────────────────────────────────

export function AllModelsDetailPage() {
  const navigate = useNavigate();
  const { modelId } = useParams<{ modelId: string }>();
  const { allModels, updatePhoneStock } = useAppData();

  const model = allModels.find(m => m.id === modelId);
  if (!model) return <div className="flex h-full items-center justify-center text-muted-foreground">型号不存在</div>;

  const [localStock, setLocalStock] = useState<Record<string, string>>(
    () => Object.fromEntries(ALL_MODEL_SUBTYPES.map(s => [s, String(model.stock[s] ?? "")]))
  );
  const [saved, setSaved] = useState(false);

  function save() {
    ALL_MODEL_SUBTYPES.forEach(s => {
      const v = parseInt(localStock[s] ?? "0") || 0;
      updatePhoneStock(model.id, s, v);
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
  }

  // Group into pairs: 小花 / 八公
  const rows = [
    ["小花喇叭", "八公喇叭"],
    ["小花尾插", "八公尾插"],
    ["小花住排", "八公住排"],
    ["小花小头", "八公小头"],
    ["小花大头", "八公大头"],
  ];
  const singles = ["指纹", "尾插口"];

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="h-full overflow-y-auto px-5 pb-32 [scrollbar-width:none]"
    >
      <header className="sticky top-0 z-20 -mx-5 bg-background/85 px-5 pb-3 pt-3 backdrop-blur-2xl">
        <button
          onClick={() => navigate("/manage/categories/all-models")}
          className="-ml-1 mb-1 flex items-center gap-1 text-sm font-bold text-primary active:opacity-70"
        >
          <ChevronLeft className="h-4 w-4" /> {model.name}
        </button>
        <h1 className="text-[28px] font-extrabold leading-tight tracking-[-0.04em]">配件子类型管理</h1>
        <p className="mt-1 text-sm font-semibold text-muted-foreground">
          {model.name} · {ALL_MODEL_SUBTYPES.length} 种配件
        </p>
      </header>

      <p className="mt-3 text-xs text-muted-foreground">填写各配件子类型的库存量</p>

      {/* Grouped rows */}
      <section className="mt-3 space-y-3">
        {rows.map(([a, b]) => (
          <div key={a} className="overflow-hidden rounded-[22px] bg-card shadow-sm ring-1 ring-border/70">
            <div className="border-b border-border/50 px-4 py-2.5">
              <p className="text-[11px] font-black uppercase tracking-wider text-muted-foreground">
                {a.replace("小花", "")} 类
              </p>
            </div>
            {[a, b].map((item, i) => (
              <div key={item} className={`flex items-center gap-3 px-4 py-3.5 ${i === 0 ? "border-b border-border/50" : ""}`}>
                <span className="flex-1 text-sm font-bold">{item}</span>
                <input
                  type="number"
                  min={0}
                  value={localStock[item] ?? ""}
                  onChange={e => setLocalStock(p => ({ ...p, [item]: e.target.value }))}
                  placeholder="0"
                  className="w-20 rounded-xl bg-muted px-3 py-2 text-right text-sm font-bold outline-none focus:ring-2 focus:ring-primary"
                />
                <span className="text-xs text-muted-foreground">件</span>
              </div>
            ))}
          </div>
        ))}

        {/* Singles */}
        <div className="overflow-hidden rounded-[22px] bg-card shadow-sm ring-1 ring-border/70">
          {singles.map((item, i) => (
            <div key={item} className={`flex items-center gap-3 px-4 py-3.5 ${i < singles.length - 1 ? "border-b border-border/50" : ""}`}>
              <span className="flex-1 text-sm font-bold">{item}</span>
              <input
                type="number"
                min={0}
                value={localStock[item] ?? ""}
                onChange={e => setLocalStock(p => ({ ...p, [item]: e.target.value }))}
                placeholder="0"
                className="w-20 rounded-xl bg-muted px-3 py-2 text-right text-sm font-bold outline-none focus:ring-2 focus:ring-primary"
              />
              <span className="text-xs text-muted-foreground">件</span>
            </div>
          ))}
        </div>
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
