/**
 * ManagedList — a reusable list with swipe-to-delete, drag-to-sort, batch select
 * Used by all category sub-pages.
 */
import { useEffect, useState, type ReactNode } from "react";
import { motion, AnimatePresence, Reorder } from "motion/react";
import { Plus, CheckSquare, Square, Pencil } from "lucide-react";
import { SwipeListItem } from "./SwipeListItem";
import { ConfirmSheet } from "./ConfirmSheet";
import { EmptyState } from "./EmptyState";

export interface ListItem { id: string; name: string; [k: string]: unknown }

interface ManagedListProps<T extends ListItem> {
  items: T[];
  onReorder: (list: T[]) => void;
  onDelete: (id: string) => void;
  onAdd: () => void;
  onTap: (item: T) => void;
  onRename?: (id: string, name: string) => void;
  renderRight?: (item: T) => ReactNode;
  emptyMessage?: string;
  emptyActionLabel?: string;
  emptyIcon?: ReactNode;
  addLabel?: string;
  confirmDeleteMessage?: string;
}

export function ManagedList<T extends ListItem>({
  items,
  onReorder,
  onDelete,
  onAdd,
  onTap,
  onRename,
  renderRight,
  emptyMessage = "暂无型号，立即添加第一个型号吧",
  emptyActionLabel = "立即添加",
  emptyIcon,
  addLabel = "添加",
  confirmDeleteMessage = "删除后无法恢复，确认删除吗？",
}: ManagedListProps<T>) {
  const [sortMode, setSortMode] = useState(false);
  const [batchMode, setBatchMode] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const [editing, setEditing] = useState<T | null>(null);
  const [batchDeleteOpen, setBatchDeleteOpen] = useState(false);

  function toggleSelect(id: string) {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function exitBatch() {
    setBatchMode(false);
    setSelected(new Set());
  }

  function confirmSingle() {
    if (pendingDelete) { onDelete(pendingDelete); setPendingDelete(null); }
  }

  function confirmBatch() {
    selected.forEach(id => onDelete(id));
    exitBatch();
    setBatchDeleteOpen(false);
  }

  if (items.length === 0 && !sortMode && !batchMode) {
    return (
      <EmptyState message={emptyMessage} actionLabel={emptyActionLabel} onAction={onAdd} icon={emptyIcon} />
    );
  }

  return (
    <div className="relative">
      {/* Toolbar */}
      <div className="mb-3 flex items-center justify-between rounded-[24px] border border-white/10 bg-card/60 p-2 shadow-[0_14px_38px_rgba(0,0,0,0.16)] backdrop-blur-2xl">
        <div className="flex gap-2">
          {!sortMode && !batchMode && (
            <>
              <button
                onClick={() => { setSortMode(true); setBatchMode(false); }}
                className="rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-xs font-black text-muted-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]"
              >
                排序
              </button>
              <button
                onClick={() => { setBatchMode(true); setSortMode(false); }}
                className="rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-xs font-black text-muted-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]"
              >
                选择
              </button>
            </>
          )}
          {sortMode && (
            <button
              onClick={() => setSortMode(false)}
              className="rounded-full bg-primary px-3.5 py-1.5 text-xs font-black text-primary-foreground shadow-[0_0_18px_rgba(45,212,191,0.25)]"
            >
              完成
            </button>
          )}
          {batchMode && (
            <>
              <button
                onClick={exitBatch}
                className="rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-xs font-black text-muted-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]"
              >
                取消
              </button>
              {selected.size > 0 && (
                <button
                  onClick={() => setBatchDeleteOpen(true)}
                  className="rounded-full bg-red-500 px-3.5 py-1.5 text-xs font-black text-white shadow-[0_0_18px_rgba(239,68,68,0.25)]"
                >
                  删除 ({selected.size})
                </button>
              )}
            </>
          )}
        </div>
        {!sortMode && !batchMode && (
          <button
            onClick={onAdd}
            className="flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-xs font-black text-primary-foreground shadow-[0_0_20px_rgba(45,212,191,0.28)]"
          >
            <Plus className="h-3.5 w-3.5" /> {addLabel}
          </button>
        )}
      </div>

      {/* List */}
      <AnimatePresence mode="popLayout">
        {sortMode ? (
          <Reorder.Group
            axis="y"
            values={items}
            onReorder={onReorder}
            className="space-y-2.5"
          >
            {items.map(item => (
              <Reorder.Item key={item.id} value={item}>
                <SwipeListItem
                  onDeleteRequest={() => {}}
                  sortMode
                  disabled
                >
                  <div className="flex items-center justify-between">
                    <span className="relative z-10 text-sm font-black tracking-[-0.015em]">{item.name}</span>
                    {renderRight?.(item)}
                  </div>
                </SwipeListItem>
              </Reorder.Item>
            ))}
          </Reorder.Group>
        ) : (
          <div className="space-y-2.5">
            {items.map(item => (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -40, height: 0, marginBottom: 0 }}
                transition={{ duration: 0.2 }}
              >
                {batchMode ? (
                  <button
                    onClick={() => toggleSelect(item.id)}
                    className="flex w-full items-center gap-3 rounded-[22px] border border-white/10 bg-card/90 px-4 py-3.5 shadow-[0_12px_30px_rgba(0,0,0,0.16)] ring-1 ring-white/5 backdrop-blur-2xl"
                  >
                    {selected.has(item.id)
                      ? <CheckSquare className="h-5 w-5 shrink-0 text-primary" />
                      : <Square className="h-5 w-5 shrink-0 text-muted-foreground/40" />
                    }
                    <span className="flex-1 text-left text-sm font-bold">{item.name}</span>
                    {renderRight?.(item)}
                  </button>
                ) : (
                  <SwipeListItem onDeleteRequest={() => setPendingDelete(item.id)}>
                    <button
                      onClick={() => onTap(item)}
                      className="group relative flex w-full items-center justify-between overflow-hidden rounded-[24px] border border-white/10 bg-card/95 px-4 py-3.5 shadow-[0_14px_36px_rgba(0,0,0,0.18)] backdrop-blur-2xl transition active:scale-[0.985] before:absolute before:inset-0 before:bg-[radial-gradient(circle_at_12%_15%,rgba(45,212,191,0.12),transparent_34%),linear-gradient(135deg,rgba(255,255,255,0.08),transparent_45%)] before:content-['']"
                    >
                      <div className="relative z-10 min-w-0 flex-1 text-left">
                        <span className="block truncate text-sm font-black tracking-[-0.015em]">{item.name}</span>
                        {typeof item.data === "object" && item.data !== null && (
                          <span className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-muted-foreground">
                            {String((item.data as Record<string, unknown>).stock ?? "").trim() !== "" && (
                              <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5">
                                库存：{String((item.data as Record<string, unknown>).stock)}
                              </span>
                            )}
                            {String((item.data as Record<string, unknown>).hezidou ?? "").trim() !== "" && (
                              <span className="rounded-full border border-teal-300/15 bg-teal-300/10 px-2 py-0.5 text-teal-200">
                                禾之豆：{String((item.data as Record<string, unknown>).hezidou)}
                              </span>
                            )}
                          </span>
                        )}
                      </div>
                      <div className="relative z-10 flex shrink-0 items-center gap-2">
                        {renderRight?.(item)}
                        {onRename && (
                          <span
                            role="button"
                            tabIndex={0}
                            onClick={e => { e.stopPropagation(); setEditing(item); }}
                            onKeyDown={e => { if (e.key === "Enter") { e.stopPropagation(); setEditing(item); } }}
                            className="grid h-8 w-8 place-items-center rounded-full border border-white/10 bg-white/5 text-muted-foreground active:scale-95"
                            aria-label={`编辑${item.name}`}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </span>
                        )}
                        <span className="text-lg font-black text-muted-foreground/50 transition group-active:translate-x-0.5">›</span>
                      </div>
                    </button>
                  </SwipeListItem>
                )}
              </motion.div>
            ))}
          </div>
        )}
      </AnimatePresence>

      {/* Single delete confirm */}
      <ConfirmSheet
        open={pendingDelete !== null}
        message={confirmDeleteMessage}
        onConfirm={confirmSingle}
        onCancel={() => setPendingDelete(null)}
      />

      {/* Batch delete confirm */}
      <ConfirmSheet
        open={batchDeleteOpen}
        title={`删除 ${selected.size} 项`}
        message={`确认批量删除所选 ${selected.size} 个项目？此操作无法撤销。若项目已有库存/报价数据，将按规则保留。`}
        onConfirm={confirmBatch}
        onCancel={() => setBatchDeleteOpen(false)}
      />

      <AddNameSheet
        open={editing !== null}
        title="编辑型号名称"
        initial={editing?.name ?? ""}
        placeholder="输入新的型号名称"
        onSubmit={name => { if (editing && onRename) onRename(editing.id, name); setEditing(null); }}
        onCancel={() => setEditing(null)}
      />
    </div>
  );
}

/** Inline text input sheet for adding/editing a single name */
export function AddNameSheet({
  open,
  title,
  initial = "",
  placeholder = "请输入名称",
  onSubmit,
  onCancel,
}: {
  open: boolean;
  title: string;
  initial?: string;
  placeholder?: string;
  onSubmit: (name: string) => void;
  onCancel: () => void;
}) {
  const [val, setVal] = useState(initial);

  useEffect(() => {
    if (open) setVal(initial);
  }, [open, initial]);

  function submit() {
    const trimmed = val.trim();
    if (!trimmed) return;
    onSubmit(trimmed);
    setVal("");
  }

  // Reset when opened with a new initial value
  if (!open) return null;

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 bg-black/55 backdrop-blur-md"
            onClick={onCancel}
          />
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 26, stiffness: 300 }}
            className="absolute bottom-0 left-0 right-0 z-50 rounded-t-[32px] border border-white/10 bg-card/95 p-6 shadow-[0_-24px_70px_rgba(0,0,0,0.38)] backdrop-blur-2xl"
          >
            <div className="mx-auto mb-5 h-1.5 w-10 rounded-full bg-muted-foreground/25" />
            <h3 className="mb-4 text-lg font-extrabold">{title}</h3>
            <input
              autoFocus
              value={val}
              onChange={e => setVal(e.target.value)}
              onKeyDown={e => e.key === "Enter" && submit()}
              placeholder={placeholder}
              className="w-full rounded-2xl border border-white/10 bg-muted/80 px-4 py-3.5 text-[15px] font-bold outline-none placeholder:text-muted-foreground/50 focus:ring-2 focus:ring-primary"
            />
            <div className="mt-4 space-y-2.5">
              <button
                onClick={submit}
                disabled={!val.trim()}
                className="w-full rounded-2xl bg-primary py-3.5 font-black text-primary-foreground shadow-[0_0_26px_rgba(45,212,191,0.28)] transition active:scale-[0.98] disabled:opacity-40"
              >
                保存
              </button>
              <button
                onClick={onCancel}
                className="w-full rounded-2xl border border-white/10 bg-muted/80 py-3.5 font-black text-foreground transition active:scale-[0.98]"
              >
                取消
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
