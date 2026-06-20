import { useState, forwardRef, type ElementType } from "react";
import { useNavigate } from "react-router";
import { motion, AnimatePresence, Reorder, useDragControls } from "motion/react";
import { Plus, ChevronRight, Smartphone, Monitor, Battery, Package, Layers, ShieldCheck, GripVertical, ChevronLeft, Pencil } from "lucide-react";
import { useAppData, type TopCategory } from "../../context";
import { ConfirmSheet } from "../shared/ConfirmSheet";
import { SwipeListItem } from "../shared/SwipeListItem";
import { AddNameSheet } from "../shared/ManagedList";

const CATEGORY_META: Record<string, { icon: ElementType; color: string; tint: string; beam: string; label: string; code: string; metric: string; accent: string }> = {
  "apple-parts": { icon: Smartphone, color: "text-sky-600", tint: "bg-sky-100/90", beam: "from-sky-400/30 via-cyan-300/10 to-transparent", label: "14 种苹果小件", code: "APL", metric: "小件", accent: "border-sky-300/30" },
  "screen":      { icon: Monitor,    color: "text-cyan-700", tint: "bg-cyan-100/90", beam: "from-cyan-400/32 via-teal-300/10 to-transparent", label: "15 个屏幕子分类", code: "LCD", metric: "屏幕", accent: "border-cyan-300/30" },
  "battery":     { icon: Battery,    color: "text-emerald-700", tint: "bg-emerald-100/90", beam: "from-emerald-400/30 via-teal-300/10 to-transparent", label: "15 个电池子分类", code: "BAT", metric: "电池", accent: "border-emerald-300/30" },
  "back-cover":  { icon: Package,    color: "text-violet-700", tint: "bg-violet-100/90", beam: "from-violet-400/32 via-fuchsia-400/10 to-transparent", label: "品牌 / 型号 / 颜色三级", code: "BKC", metric: "后壳", accent: "border-violet-300/30" },
  "all-models":  { icon: Layers,     color: "text-fuchsia-700", tint: "bg-fuchsia-100/90", beam: "from-fuchsia-400/30 via-violet-400/10 to-transparent", label: "12 种全型号配件", code: "MOD", metric: "型号", accent: "border-fuchsia-300/30" },
  "custom":      { icon: Package,    color: "text-slate-600",  tint: "bg-slate-100/90", beam: "from-slate-300/18 via-white/5 to-transparent", label: "自定义分类", code: "CUS", metric: "自定义", accent: "border-slate-300/20" },
};

function categoryPath(cat: TopCategory) {
  if (cat.type === "custom") return null;
  return `/manage/categories/${cat.type}`;
}

export function CategoryListPage() {
  const navigate = useNavigate();
  const { categories, addCategory, renameCategory, removeCategory, reorderCategories } = useAppData();
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingCategory, setEditingCategory] = useState<TopCategory | null>(null);
  
  const presetCount = categories.filter(cat => cat.type !== "custom").length;

  function handleTap(cat: TopCategory) {
    const path = categoryPath(cat);
    if (path) navigate(path);
  }

  return (
    <motion.div
      initial={{ opacity: 0, x: 14 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -14 }}
      className="relative h-full overflow-y-auto px-5 pb-[calc(env(safe-area-inset-bottom)+8rem)] text-foreground [scrollbar-width:none]"
    >
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute left-[-12%] top-0 h-52 w-52 rounded-full bg-teal-300/12 blur-3xl" />
        <div className="absolute right-[-14%] top-[12%] h-48 w-48 rounded-full bg-cyan-300/10 blur-3xl" />
      </div>

      {/* Header */}
      <header className="sticky top-0 z-20 -mx-5 px-5 pb-4 pt-4">
        <div className="absolute inset-0 bg-background/88 backdrop-blur-2xl [mask-image:linear-gradient(to_bottom,black_82%,transparent)]" />
        
        <div className="relative flex items-center justify-between">
          <button
            onClick={() => navigate("/manage")}
            className="flex h-10 items-center justify-center gap-1 rounded-full bg-white/70 pr-4 pl-2 text-[13px] font-bold text-slate-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] ring-1 ring-slate-900/10 backdrop-blur-md transition active:bg-white"
          >
            <ChevronLeft className="h-4 w-4" />
            商品管理
          </button>
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setIsEditing(!isEditing)}
              className={`flex h-10 items-center justify-center rounded-full px-4 text-[13px] font-black tracking-wide shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] ring-1 ring-slate-900/10 backdrop-blur-md transition-all active:scale-95 ${
                isEditing ? "bg-teal-500/15 text-teal-700" : "bg-white/70 text-slate-700 active:bg-white"
              }`}
            >
              {isEditing ? "完成" : "排序"}
            </button>
            <button
              onClick={() => setAddOpen(true)}
              className="grid h-10 w-10 place-items-center rounded-full bg-primary text-white shadow-[0_0_20px_rgba(45,212,191,0.3),inset_0_1px_0_rgba(255,255,255,0.5)] transition active:scale-95"
            >
              <Plus className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="relative mt-6 px-1">
          <h1 className="text-[32px] font-extrabold leading-tight tracking-[-0.04em] text-slate-950">
            分类管理
          </h1>
          <p className="mt-2 max-w-[280px] text-[13px] font-medium leading-relaxed text-slate-500">
            管理报价分类与型号。{isEditing ? "拖动右侧把手可自由调整位置。" : "左滑可进行删除，预置分类受保护。"}
          </p>
        </div>

        {/* Metrics Row */}
        <AnimatePresence>
          {!isEditing && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="relative z-10 mt-5 flex flex-wrap items-center gap-2 px-1 overflow-hidden"
            >
              <div className="flex items-center gap-1.5 rounded-full border border-border/70 bg-card px-2.5 py-1.5 shadow-sm">
                <div className="h-1.5 w-1.5 rounded-full bg-teal-500" />
                <span className="text-[11px] font-bold text-teal-700">预置 {presetCount}</span>
              </div>
              <div className="flex items-center gap-1.5 rounded-full border border-border/70 bg-card px-2.5 py-1.5 shadow-sm">
                <Layers className="h-3 w-3 text-slate-500" />
                <span className="text-[11px] font-bold text-slate-700">总类 {categories.length}</span>
              </div>
              <div className="flex items-center gap-1.5 rounded-full border border-border/70 bg-card px-2.5 py-1.5 shadow-sm">
                <ShieldCheck className="h-3.5 w-3.5 text-violet-600" />
                <span className="text-[11px] font-bold text-violet-700">删除保护</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Category list */}
      <section className="relative z-10 mt-2">
        <Reorder.Group 
          axis="y" 
          values={categories} 
          onReorder={reorderCategories} 
          className="space-y-3"
        >
          <AnimatePresence mode="popLayout">
            {categories.map((cat, i) => {
              const meta = CATEGORY_META[cat.type] ?? CATEGORY_META.custom;
              const path = categoryPath(cat);
              return (
                <CategoryItem 
                   key={cat.id} 
                   cat={cat} 
                   meta={meta}
                   index={i} 
                   isEditing={isEditing} 
                   path={path}
                   onDelete={() => setPendingDelete(cat.id)}
                   onEdit={() => setEditingCategory(cat)}
                   onTap={() => { if (!isEditing && path) handleTap(cat); }}
                />
              );
            })}
          </AnimatePresence>
        </Reorder.Group>
      </section>

      <ConfirmSheet
        open={pendingDelete !== null}
        message="删除后无法恢复，确认删除该分类吗？"
        onConfirm={() => { if (pendingDelete) { removeCategory(pendingDelete); setPendingDelete(null); } }}
        onCancel={() => setPendingDelete(null)}
      />

      <AddNameSheet
        open={addOpen}
        title="添加分类"
        placeholder="输入分类名称"
        onSubmit={name => { addCategory(name); setAddOpen(false); }}
        onCancel={() => setAddOpen(false)}
      />

      <AddNameSheet
        open={editingCategory !== null}
        title="编辑分类名称"
        initial={editingCategory?.name ?? ""}
        placeholder="输入新的分类名称"
        onSubmit={name => { if (editingCategory) renameCategory(editingCategory.id, name); setEditingCategory(null); }}
        onCancel={() => setEditingCategory(null)}
      />
    </motion.div>
  );
}

const CategoryItem = forwardRef<HTMLLIElement, {
  cat: TopCategory;
  meta: typeof CATEGORY_META[string];
  index: number;
  isEditing: boolean;
  path: string | null;
  onDelete: () => void;
  onEdit: () => void;
  onTap: () => void;
}>(({
  cat,
  meta,
  index,
  isEditing,
  path,
  onDelete,
  onEdit,
  onTap,
}, ref) => {
  const dragControls = useDragControls();
  const Icon = meta.icon;

  return (
    <Reorder.Item
      value={cat}
      id={cat.id}
      ref={ref}
      dragListener={false}
      dragControls={dragControls}
      initial={{ opacity: 0, y: 15, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, x: -30, height: 0, marginBottom: 0 }}
      transition={{ duration: 0.25, type: "spring", bounce: 0.2 }}
      className="relative"
    >
      <SwipeListItem disabled={isEditing} onDeleteRequest={onDelete}>
        <div
          onClick={onTap}
          className={`group relative flex w-full items-center gap-3.5 overflow-hidden rounded-[24px] border border-border/70 bg-card p-3.5 shadow-sm transition duration-200 ${
            !isEditing && path ? "active:scale-[0.985] active:bg-white" : ""
          } ${!path && !isEditing ? "opacity-80" : ""} ${meta.accent}`}
        >
          <span className={`absolute inset-y-0 left-0 w-24 bg-gradient-to-r opacity-30 ${meta.beam}`} />

          <div className="absolute bottom-3 right-5 text-[38px] font-black leading-none tracking-[-0.06em] text-slate-900/[0.035] pointer-events-none">
            {String(index + 1).padStart(2, "0")}
          </div>
          
          <div className={`relative z-10 grid h-13 w-13 shrink-0 place-items-center rounded-[20px] border border-border/70 ${meta.tint}`}>
            <Icon className={`h-6 w-6 ${meta.color} `} />
          </div>

          <div className="relative z-10 flex-1 min-w-0 py-0.5 text-left">
             <div className="mb-1.5 flex items-center gap-2">
               <span className="rounded-full border border-border/70 bg-muted px-2 py-0.5 text-[10px] font-black uppercase tracking-[0.12em] text-slate-600">
                 {meta.code}
               </span>
               {cat.type !== "custom" && (
                 <span className="inline-flex items-center gap-1 rounded-full border border-teal-500/15 bg-teal-500/8 px-2 py-0.5 text-[10px] font-black text-teal-700">
                   <ShieldCheck className="h-3 w-3" /> 保护
                 </span>
               )}
             </div>
             <p className="truncate text-[16px] font-black tracking-[-0.01em] text-slate-950">{cat.name}</p>
             <p className="mt-0.5 truncate text-[12px] font-semibold text-slate-500">{cat.count || meta.label}</p>
          </div>

          <div className="relative z-10 flex shrink-0 items-center justify-center gap-1 pl-1 pr-1">
            {!isEditing && (
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); onEdit(); }}
                className="grid h-9 w-9 place-items-center rounded-full bg-slate-900/[0.04] text-slate-500 ring-1 ring-slate-900/10 transition active:scale-95 active:bg-slate-900/[0.08]"
                aria-label={`编辑${cat.name}`}
              >
                <Pencil className="h-4 w-4" />
              </button>
            )}
            <AnimatePresence mode="popLayout" initial={false}>
              {isEditing ? (
                <motion.div
                  key="drag"
                  initial={{ opacity: 0, scale: 0.5, rotate: -45 }}
                  animate={{ opacity: 1, scale: 1, rotate: 0 }}
                  exit={{ opacity: 0, scale: 0.5, rotate: 45 }}
                  transition={{ duration: 0.2 }}
                  className="touch-none p-2 -m-2 cursor-grab active:cursor-grabbing"
                  onPointerDown={(e) => dragControls.start(e)}
                >
                  <GripVertical className="h-5 w-5 text-slate-400" />
                </motion.div>
              ) : (
                <motion.div
                  key="arrow"
                  initial={{ opacity: 0, scale: 0.5, x: -10 }}
                  animate={{ opacity: 1, scale: 1, x: 0 }}
                  exit={{ opacity: 0, scale: 0.5, x: 10 }}
                  transition={{ duration: 0.2 }}
                >
                  {path ? (
                    <ChevronRight className="h-5 w-5 text-slate-400 transition group-active:translate-x-0.5 group-active:text-slate-600" />
                  ) : null}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </SwipeListItem>
    </Reorder.Item>
  );
});
