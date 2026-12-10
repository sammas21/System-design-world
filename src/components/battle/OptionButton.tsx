"use client";
import { motion } from "framer-motion";
import { Icon } from "@/components/ui/Icon";
import { cx } from "@/components/ui/primitives";

export type OptionState = "idle" | "submitting" | "correct" | "wrong" | "dim" | "pending";

export function OptionButton({ letter, text, state, onClick, disabled }: { letter: string; text: string; state: OptionState; onClick: () => void; disabled: boolean }) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      disabled={disabled}
      whileTap={disabled ? undefined : { scale: 0.98 }}
      animate={state === "wrong" ? { x: [0, -8, 8, -5, 5, 0] } : state === "correct" ? { scale: [1, 1.03, 1] } : {}}
      transition={{ duration: 0.4 }}
      className={cx(
        "tap flex w-full items-center gap-3 rounded-2xl border-2 px-3.5 py-3 text-left text-[15px] font-semibold leading-snug transition-colors",
        state === "idle" && "border-line bg-surface-2 hover:border-primary/60",
        state === "submitting" && "border-primary bg-primary/15",
        state === "pending" && "border-warning/60 bg-warning/10",
        state === "correct" && "border-success bg-success-soft",
        state === "wrong" && "border-danger bg-danger-soft",
        state === "dim" && "border-line bg-surface-2 opacity-50",
      )}
      aria-pressed={state === "submitting" || state === "correct" || state === "wrong"}
    >
      <span
        className={cx(
          "grid h-8 w-8 shrink-0 place-items-center rounded-xl text-sm font-black uppercase",
          state === "correct" ? "bg-success text-white" : state === "wrong" ? "bg-danger text-white" : state === "submitting" ? "gradient-primary text-white" : "bg-surface-3 text-muted",
        )}
      >
        {state === "correct" ? <Icon name="check" size={16} /> : state === "wrong" ? <Icon name="close" size={16} /> : letter}
      </span>
      <span className="flex-1">{text}</span>
      {state === "submitting" && <span className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" aria-label="Checking" />}
    </motion.button>
  );
}
