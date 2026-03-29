// src/components/ui/Dialog.tsx
import * as React from "react"
import { motion, AnimatePresence } from "framer-motion"
import { X } from "lucide-react"
import { cn } from "../../lib/utils"

interface DialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  children: React.ReactNode
}

export function Dialog({ open, onOpenChange, children }: DialogProps) {
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm"
            onClick={() => onOpenChange(false)}
          />
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 touch-none pointer-events-none">
            {children}
          </div>
        </>
      )}
    </AnimatePresence>
  )
}

export function DialogContent({
  children,
  className,
  onClose,
}: {
  children: React.ReactNode
  className?: string
  onClose?: () => void
}) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95, y: 15 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95, y: 15 }}
      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }} // Apple HIG standard ease-out curve
      className={cn(
        "relative w-full max-w-lg pointer-events-auto rounded-[32px] bg-white p-8 shadow-2xl",
        className
      )}
    >
      {onClose && (
        <button
          onClick={onClose}
          className="absolute right-6 top-6 rounded-full p-2 text-slate-400 hover:bg-slate-100 active:bg-slate-200 transition-colors"
        >
          <X className="h-6 w-6" />
        </button>
      )}
      {children}
    </motion.div>
  )
}

export const DialogTitle = ({ children, className }: { children: React.ReactNode, className?: string }) => (
  <h2 className={cn("text-2xl font-bold tracking-tight text-slate-900", className)}>{children}</h2>
)

export const DialogDescription = ({ children, className }: { children: React.ReactNode, className?: string }) => (
  <p className={cn("text-base font-medium text-slate-500 mt-2", className)}>{children}</p>
)
