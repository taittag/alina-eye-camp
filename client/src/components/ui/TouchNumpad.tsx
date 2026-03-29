// src/components/ui/TouchNumpad.tsx
import * as React from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Delete, Check } from "lucide-react"

import { cn } from "../../lib/utils"

interface TouchNumpadProps {
  value: string
  onChange: (val: string) => void
  onSubmit?: () => void
  disabled?: boolean
  maxLength?: number
  allowDecimal?: boolean
  className?: string
}

export function TouchNumpad({
  value,
  onChange,
  onSubmit,
  disabled = false,
  maxLength = 10,
  allowDecimal = false,
  className
}: TouchNumpadProps) {
  const handleKey = (key: string) => {
    if (disabled) return
    if (value.length >= maxLength && key !== "del") return

    if (key === "del") {
      onChange(value.slice(0, -1))
    } else if (key === ".") {
      if (!allowDecimal || value.includes(".")) return
      onChange(value + (value.length === 0 ? "0." : "."))
    } else {
      onChange(value + key)
    }
  }

  const btnClass = "h-[72px] sm:h-20 w-full touch-manipulation select-none flex items-center justify-center rounded-[20px] bg-white text-3xl font-semibold text-slate-900 shadow-sm border border-slate-200 active:bg-slate-100 active:scale-[0.96] transition-all disabled:opacity-50"

  const keys = [
    ["1", "2", "3"],
    ["4", "5", "6"],
    ["7", "8", "9"],
    [allowDecimal ? "." : "", "0", "del"]
  ]

  return (
    <div className={cn("w-full max-w-sm mx-auto p-4", className)}>
      <div className="grid grid-cols-3 gap-3">
        {keys.map((row, rIdx) => 
          row.map((key, cIdx) => (
            key === "" ? (
              <div key={`${rIdx}-${cIdx}`} />
            ) : key === "del" ? (
              <button
                key="del"
                onClick={() => handleKey("del")}
                disabled={disabled}
                className={cn(btnClass, "bg-slate-50 text-slate-600")}
              >
                <Delete size={32} />
              </button>
            ) : (
              <button
                key={key}
                onClick={() => handleKey(key)}
                disabled={disabled}
                className={btnClass}
              >
                {key}
              </button>
            )
          ))
        )}
      </div>
      {onSubmit && (
        <button
          onClick={onSubmit}
          disabled={disabled || value.length === 0}
          className="mt-4 w-full h-[72px] rounded-[24px] bg-blue-600 text-white shadow-md text-xl font-bold active:scale-[0.97] active:bg-blue-700 transition-all flex items-center justify-center shadow-[0_8px_16px_rgba(37,99,235,0.2)] disabled:opacity-50"
        >
          <Check className="mr-2" size={28} /> Confirm
        </button>
      )}
    </div>
  )
}
