// PageTransition wrappers
import { motion } from "framer-motion"
import { ReactNode } from "react"

const pageVariants = {
  initial: { opacity: 0.2, y: 15, scale: 0.99 },
  animate: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, scale: 0.98 },
}

export const PageTransition = ({ children, className }: { children: ReactNode, className?: string }) => {
  return (
    <motion.div
      initial="initial"
      animate="animate"
      exit="exit"
      variants={pageVariants}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }} // Apple HIG standard ease-out curve
      className={className}
    >
      {children}
    </motion.div>
  )
}
