import { useState } from "react";
import { useNavigate, useParams } from "react-router";
import { motion } from "motion/react";
import { ChevronLeft, Smartphone } from "lucide-react";
import { useAppData, APPLE_PARTS_ACCESSORIES } from "../../context";
import { ManagedList, AddNameSheet } from "../shared/ManagedList";

// ─── Model List ───────────────────────────────────────────────────────────────

export function ApplePartsListPage() {
  const navigate = useNavigate();
  const { appleParts, addAppleModel, removeAppleModel, renameAppleModel, reorderAppleModels } = useAppData();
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
        <h1 className="text-[32px] font-extrabold leading-tight tracking-[-0.04em]">
          南方科技苹果小件报价
        </h1>
        <p className="mt-1 text-sm font-semibold text-muted-foreground">
          {appleParts.length} 个型号 · 点击进入配件管理
        </p>
      </header>

      <div className="mt-4">
        <ManagedList
          items={appleParts}
          onReorder={reorderAppleModels}
          onDelete={removeAppleModel}
          onRename={renameAppleModel}
          onAdd={() => setAddOpen(true)}
          onTap={item => navigate(`/manage/categories/apple-parts/${item.id}`)}
          emptyMessage="暂无型号，立即添加第一个型号吧"
          emptyIcon={<Smartphone className="h-9 w-9 text-primary" />}
          renderRight={item => {
            const filled = APPLE_PARTS_ACCESSORIES.filter(a => (item.stock[a] ?? 0) > 0).length;
            return (
              <span className="text-xs font-semibold text-muted-foreground">
                {filled}/{APPLE_PARTS_ACCESSORIES.length} 项
              </span>
            );
          }}
        />
      </div>

      <AddNameSheet
        open={addOpen}
        title="添加型号"
        placeholder="例如：iPhone 14 Pro"
        onSubmit={name => { addAppleModel(name); setAddOpen(false); }}
        onCancel={() => setAddOpen(false)}
      />
    </motion.div>
  );
}

// ─── Accessories Form ─────────────────────────────────────────────────────────

export function ApplePartsDetailPage() {
  const navigate = useNavigate();
  const { modelId } = useParams<{ modelId: string }>();
  const { appleParts, updateAppleStock } = useAppData();

  const model = appleParts.find(m => m.id === modelId);
  if (!model) {
    return (
      <div className="flex h-full items-center justify-center text-muted-foreground">
        型号不存在
      </div>
    );
  }

  const [localStock, setLocalStock] = useState<Record<string, string>>(
    () => Object.fromEntries(APPLE_PARTS_ACCESSORIES.map(a => [a, String(model.stock[a] ?? "")]))
  );
  const [saved, setSaved] = useState(false);

  function save() {
    APPLE_PARTS_ACCESSORIES.forEach(a => {
      const v = parseInt(localStock[a] ?? "0") || 0;
      updateAppleStock(model.id, a, v);
    });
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
          onClick={() => navigate("/manage/categories/apple-parts")}
          className="-ml-1 mb-1 flex items-center gap-1 text-sm font-bold text-primary active:opacity-70"
        >
          <ChevronLeft className="h-4 w-4" /> {model.name}
        </button>
        <h1 className="text-[28px] font-extrabold leading-tight tracking-[-0.03em]">配件子分类管理</h1>
        <p className="mt-1 text-sm font-semibold text-muted-foreground">
          {model.name} · {APPLE_PARTS_ACCESSORIES.length} 种配件
        </p>
      </header>

      <p className="mt-3 text-xs text-muted-foreground">填写各配件的库存量（为空默认 0）</p>

      <section className="mt-3 overflow-hidden rounded-[26px] bg-card shadow-sm ring-1 ring-border/70">
        {APPLE_PARTS_ACCESSORIES.map((acc, i) => (
          <div
            key={acc}
            className={`flex items-center gap-3 px-4 py-3.5 ${i < APPLE_PARTS_ACCESSORIES.length - 1 ? "border-b border-border/50" : ""}`}
          >
            <span className="min-w-0 flex-1 text-sm font-bold">{acc}</span>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={0}
                value={localStock[acc] ?? ""}
                onChange={e => setLocalStock(p => ({ ...p, [acc]: e.target.value }))}
                placeholder="0"
                className="w-20 rounded-xl bg-muted px-3 py-2 text-right text-sm font-bold outline-none focus:ring-2 focus:ring-primary"
              />
              <span className="text-xs text-muted-foreground">件</span>
            </div>
          </div>
        ))}
      </section>

      {/* Save button */}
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
