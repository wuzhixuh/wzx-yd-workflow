import { useRef, useState, type ReactNode } from "react";
import { motion, useAnimationControls } from "motion/react";
import { GripVertical } from "lucide-react";

const DELETE_WIDTH = 80;
const SWIPE_THRESHOLD = 48;

interface SwipeListItemProps {
  children: ReactNode;
  onDeleteRequest: () => void;
  sortMode?: boolean;
  /** provided by Reorder.Item when in sort mode */
  dragHandleProps?: Record<string, unknown>;
  disabled?: boolean;
}

export function SwipeListItem({
  children,
  onDeleteRequest,
  sortMode = false,
  disabled = false,
}: SwipeListItemProps) {
  const controls = useAnimationControls();
  const [revealed, setRevealed] = useState(false);
  const startX = useRef(0);

  function reveal() {
    setRevealed(true);
    controls.start({ x: -DELETE_WIDTH, transition: { type: "spring", stiffness: 400, damping: 30 } });
  }
  function hide() {
    setRevealed(false);
    controls.start({ x: 0, transition: { type: "spring", stiffness: 400, damping: 30 } });
  }

  if (sortMode) {
    return (
      <div className="flex items-center gap-3 rounded-[22px] border border-white/10 bg-card/90 px-4 py-3.5 shadow-[0_14px_34px_rgba(0,0,0,0.18)] ring-1 ring-white/5 backdrop-blur-2xl">
        <div className="flex-1">{children}</div>
        <GripVertical className="h-5 w-5 shrink-0 text-muted-foreground/50" />
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-[24px]">
      {/* Delete reveal zone */}
      <div
        className="absolute inset-y-0 right-0 flex items-center justify-center rounded-r-[24px] bg-gradient-to-b from-red-500 to-rose-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.25)]"
        style={{ width: DELETE_WIDTH }}
      >
        <button
          className="h-full w-full text-sm font-black text-white active:bg-red-600/70"
          onClick={() => { hide(); onDeleteRequest(); }}
        >
          删除
        </button>
      </div>

      {/* Swipeable content */}
      <motion.div
        animate={controls}
        drag={disabled ? false : "x"}
        dragConstraints={{ left: -DELETE_WIDTH, right: 0 }}
        dragElastic={{ left: 0.05, right: 0 }}
        dragMomentum={false}
        onDragStart={(_, info) => { startX.current = info.point.x; }}
        onDragEnd={(_, { offset }) => {
          if (offset.x < -SWIPE_THRESHOLD) reveal();
          else hide();
        }}
        onClick={() => { if (revealed) hide(); }}
        className="relative z-10 bg-background"
        style={{ borderRadius: 24 }}
      >
        {children}
      </motion.div>
    </div>
  );
}
