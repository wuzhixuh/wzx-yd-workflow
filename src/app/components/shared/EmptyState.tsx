import { motion } from "motion/react";
import { PackagePlus } from "lucide-react";

interface EmptyStateProps {
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: React.ReactNode;
}

export function EmptyState({
  message = "暂无数据，立即添加第一个吧",
  actionLabel = "立即添加",
  onAction,
  icon,
}: EmptyStateProps) {
  return (
    <div className="relative overflow-hidden rounded-[30px] border border-white/10 bg-card/60 px-6 py-16 text-center shadow-[0_18px_50px_rgba(0,0,0,0.18)] backdrop-blur-2xl">
      <motion.div
        animate={{ y: [0, -8, 0], opacity: [0.6, 1, 0.6] }}
        transition={{ repeat: Infinity, duration: 2.4, ease: "easeInOut" }}
        className="relative z-10 mx-auto mb-5 grid h-20 w-20 place-items-center rounded-[28px] border border-teal-300/20 bg-primary/10 shadow-[0_0_34px_rgba(45,212,191,0.16)]"
      >
        {icon ?? <PackagePlus className="h-9 w-9 text-primary" />}
      </motion.div>
      <div className="pointer-events-none absolute -left-20 top-8 h-44 w-44 rounded-full bg-teal-300/10 blur-3xl" />
      <div className="pointer-events-none absolute -right-20 bottom-4 h-44 w-44 rounded-full bg-violet-400/10 blur-3xl" />
      <p className="relative z-10 text-sm font-bold text-muted-foreground">{message}</p>
      {onAction && (
        <button
          onClick={onAction}
          className="relative z-10 mt-5 rounded-2xl bg-primary px-6 py-2.5 text-sm font-black text-primary-foreground shadow-[0_0_24px_rgba(45,212,191,0.28)] transition active:scale-95"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
