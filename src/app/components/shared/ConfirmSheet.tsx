import { motion, AnimatePresence } from "motion/react";

interface ConfirmSheetProps {
  open: boolean;
  title?: string;
  message: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmSheet({
  open,
  title = "确认删除",
  message,
  confirmLabel = "删除",
  onConfirm,
  onCancel,
}: ConfirmSheetProps) {
  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 bg-black/55 backdrop-blur-md"
            onClick={onCancel}
          />
          {/* Sheet */}
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 26, stiffness: 300 }}
            className="absolute bottom-0 left-0 right-0 z-50 overflow-hidden rounded-t-[32px] border border-white/10 bg-card/95 shadow-[0_-24px_70px_rgba(0,0,0,0.38)] backdrop-blur-2xl"
          >
            <div className="relative p-6">
              <div className="pointer-events-none absolute -right-14 -top-14 h-36 w-36 rounded-full bg-red-500/15 blur-3xl" />
              <div className="pointer-events-none absolute -left-14 bottom-0 h-32 w-32 rounded-full bg-teal-300/10 blur-3xl" />
              {/* Handle */}
              <div className="mx-auto mb-5 h-1.5 w-10 rounded-full bg-muted-foreground/25" />
              <h3 className="relative text-center text-lg font-black tracking-[-0.02em]">{title}</h3>
              <p className="relative mt-2 text-center text-sm font-semibold leading-6 text-muted-foreground">{message}</p>
              <div className="mt-6 space-y-2.5">
                <button
                  onClick={onConfirm}
                  className="w-full rounded-2xl bg-gradient-to-r from-red-500 to-rose-600 py-3.5 text-center font-black text-white shadow-[0_0_24px_rgba(239,68,68,0.28)] transition active:scale-[0.98] active:bg-red-600"
                >
                  {confirmLabel}
                </button>
                <button
                  onClick={onCancel}
                  className="w-full rounded-2xl border border-white/10 bg-muted/80 py-3.5 text-center font-black text-foreground transition active:scale-[0.98]"
                >
                  取消
                </button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
