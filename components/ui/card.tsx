import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

// Hairline-outlined surfaces: page cards (p-6), compact cards (p-4), chat cards (p-3.5).
const cardVariants = cva("border border-border bg-card text-card-foreground", {
  variants: {
    size: {
      default: "rounded-2xl p-6",
      compact: "rounded-2xl p-4",
      chat: "rounded-xl p-3.5 shadow-sm",
    },
  },
  defaultVariants: { size: "default" },
})

function Card({
  className,
  size,
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof cardVariants>) {
  return <div data-slot="card" className={cn(cardVariants({ size }), className)} {...props} />
}

function CardTitle({ className, ...props }: React.ComponentProps<"h2">) {
  return (
    <h2
      data-slot="card-title"
      className={cn("text-sm font-semibold tracking-tight", className)}
      {...props}
    />
  )
}

function CardDescription({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p
      data-slot="card-description"
      className={cn("mt-1 text-sm leading-6 text-muted-foreground", className)}
      {...props}
    />
  )
}

export { Card, CardTitle, CardDescription, cardVariants }
