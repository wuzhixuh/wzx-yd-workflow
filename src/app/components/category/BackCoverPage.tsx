import { useState } from "react";
import { useNavigate, useParams } from "react-router";
import { motion } from "motion/react";
import { ChevronLeft, Package, Plus } from "lucide-react";
import { useAppData } from "../../context";
import { ManagedList, AddNameSheet } from "../shared/ManagedList";
import { ConfirmSheet } from "../shared/ConfirmSheet";
import { SwipeListItem } from "../shared/SwipeListItem";
import { EmptyState } from "../shared/EmptyState";

// ─── Brand list ───────────────────────────────────────────────────────────

export function BackCoverBrandsPage() {
  const navigate = useNavigate();
  const { backCover, addBackBrand, removeBackBrand, renameBackBrand, reorderBackBrands } = useAppData();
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
        <h1 className="text-[28px] font-extrabold leading-tight tracking-[-0.04em]">全新全原后壳报价</h1>
        <p className="mt-1 text-sm font-semibold text-muted-foreground">
          {backCover.length} 个品牌
        </p>
      </header>

      <div className="mt-4">
        <ManagedList
          items={backCover}
          onReorder={reorderBackBrands}
          onDelete={removeBackBrand}
          onRename={renameBackBrand}
          onAdd={() => setAddOpen(true)}
          onTap={item => navigate(`/manage/categories/back-cover/${item.id}`)}
          emptyMessage="暂无品牌，立即添加第一个品牌吧"
          emptyActionLabel="立即添加"
          emptyIcon={<Package className="h-9 w-9 text-primary" />}
          addLabel="添加品牌"
          renderRight={item => (
            <span className="text-xs text-muted-foreground">{item.models.length} 个型号</span>
          )}
        />
      </div>

      <AddNameSheet
        open={addOpen}
        title="添加品牌"
        placeholder="例如：苹果 / 华为 / 小米"
        onSubmit={name => { addBackBrand(name); setAddOpen(false); }}
        onCancel={() => setAddOpen(false)}
      />
    </motion.div>
  );
}

// ─── Model list for a brand ───────────────────────────────────────────────

export function BackCoverModelsPage() {
  const navigate = useNavigate();
  const { brandId } = useParams<{ brandId: string }>();
  const { backCover, addBackModel, removeBackModel, renameBackModel, reorderBackModels } = useAppData();
  const [addOpen, setAddOpen] = useState(false);

  const brand = backCover.find(b => b.id === brandId);
  if (!brand) return <div className="p-10 text-center text-muted-foreground">品牌不存在</div>;

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="relative h-full overflow-y-auto px-5 pb-[calc(env(safe-area-inset-bottom)+8rem)] [scrollbar-width:none]"
    >
      <header className="sticky top-0 z-20 -mx-5 bg-background/85 px-5 pb-3 pt-3 backdrop-blur-2xl">
        <button
          onClick={() => navigate("/manage/categories/back-cover")}
          className="-ml-1 mb-1 flex items-center gap-1 text-sm font-bold text-primary active:opacity-70"
        >
          <ChevronLeft className="h-4 w-4" /> 全新全原后壳报价
        </button>
        <h1 className="text-[28px] font-extrabold leading-tight tracking-[-0.04em]">型号列表</h1>
        <p className="mt-1 text-sm font-semibold text-muted-foreground">
          {brand.name} · {brand.models.length} 个型号
        </p>
      </header>

      <div className="mt-4">
        <ManagedList
          items={brand.models}
          onReorder={list => reorderBackModels(brandId!, list)}
          onDelete={id => removeBackModel(brandId!, id)}
          onRename={(id, name) => renameBackModel(brandId!, id, name)}
          onAdd={() => setAddOpen(true)}
          onTap={item => navigate(`/manage/categories/back-cover/${brandId}/${item.id}`)}
          emptyMessage="暂无型号，立即添加第一个型号吧"
          emptyIcon={<Package className="h-9 w-9 text-primary" />}
          renderRight={item => (
            <span className="text-xs text-muted-foreground">{item.colors.length} 个颜色</span>
          )}
        />
      </div>

      <AddNameSheet
        open={addOpen}
        title="添加型号"
        placeholder="例如：iPhone 15 Pro Max"
        onSubmit={name => { addBackModel(brandId!, name); setAddOpen(false); }}
        onCancel={() => setAddOpen(false)}
      />
    </motion.div>
  );
}

// ─── Color + price management ─────────────────────────────────────────────

export function BackCoverColorsPage() {
  const navigate = useNavigate();
  const { brandId, modelId } = useParams<{ brandId: string; modelId: string }>();
  const { backCover, addBackColor, removeBackColor, updateBackColor, reorderBackColors } = useAppData();

  const brand = backCover.find(b => b.id === brandId);
  const model = brand?.models.find(m => m.id === modelId);

  if (!brand || !model) return <div className="p-10 text-center text-muted-foreground">型号不存在</div>;

  const [addSheet, setAddSheet] = useState(false);
  const [newName, setNewName] = useState("");
  const [newPrice, setNewPrice] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editPrice, setEditPrice] = useState("");
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  function addColor() {
    if (!newName.trim()) return;
    addBackColor(brandId!, modelId!, newName.trim(), newPrice.trim());
    setNewName(""); setNewPrice(""); setAddSheet(false);
    setSaved(true); setTimeout(() => setSaved(false), 1200);
  }

  function saveEdit() {
    if (!editingId || !editName.trim()) return;
    updateBackColor(brandId!, modelId!, editingId, editName.trim(), editPrice.trim());
    setEditingId(null);
    setSaved(true); setTimeout(() => setSaved(false), 1200);
  }

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="relative h-full overflow-y-auto px-5 pb-32 [scrollbar-width:none]"
    >
      <header className="sticky top-0 z-20 -mx-5 bg-background/85 px-5 pb-3 pt-3 backdrop-blur-2xl">
        <button
          onClick={() => navigate(`/manage/categories/back-cover/${brandId}`)}
          className="-ml-1 mb-1 flex items-center gap-1 text-sm font-bold text-primary active:opacity-70"
        >
          <ChevronLeft className="h-4 w-4" /> {brand.name}
        </button>
        <h1 className="text-[28px] font-extrabold leading-tight tracking-[-0.04em]">颜色与报价管理</h1>
        <p className="mt-1 text-sm font-semibold text-muted-foreground">
          {model.name} · {model.colors.length} 个颜色
        </p>
      </header>

      <div className="mt-3 flex items-center justify-between">
        <p className="text-xs text-muted-foreground">向左滑动可删除</p>
        <button
          onClick={() => setAddSheet(true)}
          className="flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-xs font-bold text-primary-foreground shadow-[0_4px_12px_rgba(15,159,143,0.3)]"
        >
          <Plus className="h-3.5 w-3.5" /> 添加颜色
        </button>
      </div>

      {model.colors.length === 0 ? (
        <EmptyState
          message="暂无颜色，立即添加第一个颜色吧"
          actionLabel="立即添加"
          onAction={() => setAddSheet(true)}
        />
      ) : (
        <section className="mt-3 space-y-2.5">
          {model.colors.map(color => (
            <SwipeListItem key={color.id} onDeleteRequest={() => setPendingDelete(color.id)}>
              {editingId === color.id ? (
                <div className="flex items-center gap-2 px-4 py-3">
                  <input
                    autoFocus
                    value={editName}
                    onChange={e => setEditName(e.target.value)}
                    className="flex-1 rounded-xl bg-muted px-3 py-2 text-sm font-bold outline-none focus:ring-2 focus:ring-primary"
                    placeholder="颜色名称"
                  />
                  <input
                    value={editPrice}
                    onChange={e => setEditPrice(e.target.value)}
                    className="w-24 rounded-xl bg-muted px-3 py-2 text-right text-sm font-bold outline-none focus:ring-2 focus:ring-primary"
                    placeholder="报价"
                  />
                  <button onClick={saveEdit} className="rounded-lg bg-primary px-3 py-2 text-xs font-bold text-white">保存</button>
                  <button onClick={() => setEditingId(null)} className="text-xs text-muted-foreground">取消</button>
                </div>
              ) : (
                <button
                  onClick={() => { setEditingId(color.id); setEditName(color.name); setEditPrice(color.price); }}
                  className="flex w-full items-center gap-3 px-4 py-3.5"
                >
                  <div className="flex-1 text-left">
                    <p className="text-sm font-bold">{color.name}</p>
                  </div>
                  <p className="text-sm font-extrabold text-primary">{color.price ? `¥${color.price}` : "未定价"}</p>
                  <span className="text-xs text-muted-foreground/50">编辑 ›</span>
                </button>
              )}
            </SwipeListItem>
          ))}
        </section>
      )}

      {/* Add color sheet */}
      {addSheet && (
        <>
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 bg-black/40 backdrop-blur-sm"
            onClick={() => setAddSheet(false)}
          />
          <motion.div
            initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 26, stiffness: 300 }}
            className="absolute bottom-0 left-0 right-0 z-50 rounded-t-[30px] bg-card p-6 shadow-[0_-20px_60px_rgba(0,0,0,0.25)]"
          >
            <div className="mx-auto mb-5 h-1.5 w-10 rounded-full bg-muted-foreground/25" />
            <h3 className="mb-4 text-lg font-extrabold">添加颜色</h3>
            <div className="space-y-3">
              <input
                autoFocus
                value={newName}
                onChange={e => setNewName(e.target.value)}
                placeholder="颜色名称，例如：深空黑"
                className="w-full rounded-2xl bg-muted px-4 py-3.5 text-[15px] font-semibold outline-none focus:ring-2 focus:ring-primary"
              />
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-muted-foreground">后壳报价</span>
                <input
                  value={newPrice}
                  onChange={e => setNewPrice(e.target.value)}
                  placeholder="0"
                  className="flex-1 rounded-2xl bg-muted px-4 py-3.5 text-right text-[15px] font-bold outline-none focus:ring-2 focus:ring-primary"
                />
                <span className="text-sm font-bold text-muted-foreground">元</span>
              </div>
            </div>
            <div className="mt-4 space-y-2.5">
              <button
                onClick={addColor}
                disabled={!newName.trim()}
                className="w-full rounded-2xl bg-primary py-3.5 font-bold text-primary-foreground shadow-[0_8px_20px_rgba(15,159,143,0.3)] transition active:scale-[0.98] disabled:opacity-40"
              >
                保存
              </button>
              <button
                onClick={() => { setAddSheet(false); setNewName(""); setNewPrice(""); }}
                className="w-full rounded-2xl bg-muted py-3.5 font-bold transition active:scale-[0.98]"
              >
                取消
              </button>
            </div>
          </motion.div>
        </>
      )}

      <ConfirmSheet
        open={pendingDelete !== null}
        message="删除该颜色后无法恢复，确认删除吗？"
        onConfirm={() => { if (pendingDelete) { removeBackColor(brandId!, modelId!, pendingDelete); setPendingDelete(null); } }}
        onCancel={() => setPendingDelete(null)}
      />
    </motion.div>
  );
}
