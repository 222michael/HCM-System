import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "../../lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap rounded-xl text-base font-semibold transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-600 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 gpu-accelerated",
  {
    variants: {
      variant: {
        primary: "bg-primary-gradient text-white shadow-lg hover:shadow-xl hover:-translate-y-1 active:translate-y-0",
        secondary: "border-2 border-purple-600 bg-transparent text-purple-600 hover:bg-purple-50 dark:hover:bg-purple-900/20 hover:-translate-y-1",
        ghost: "hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-gray-100",
        success: "bg-green-gradient text-white shadow-lg hover:shadow-green-glow hover:-translate-y-1",
        danger: "bg-red-gradient text-white shadow-lg hover:shadow-lg hover:-translate-y-1",
        warning: "bg-orange-gradient text-white shadow-lg hover:shadow-lg hover:-translate-y-1",
        outline: "border border-gray-300 dark:border-gray-600 bg-transparent hover:bg-gray-50 dark:hover:bg-gray-800"
      },
      size: {
        sm: "h-9 px-4 py-2 text-sm",
        default: "h-12 px-6 py-4",
        lg: "h-14 px-8 py-4 text-lg",
        xl: "h-16 px-10 py-5 text-xl",
        icon: "h-10 w-10"
      }
    },
    defaultVariants: {
      variant: "primary",
      size: "default"
    }
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  loading?: boolean
  icon?: React.ReactNode
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, loading, icon, children, disabled, ...props }, ref) => {
    return (
      <button
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        disabled={disabled || loading}
        aria-disabled={disabled || loading}
        aria-busy={loading}
        {...props}
      >
        {loading ? (
          <>
            <div 
              className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"
              aria-hidden="true"
            />
            <span className="sr-only">Loading...</span>
          </>
        ) : icon ? (
          <span className="mr-2" aria-hidden="true">{icon}</span>
        ) : null}
        {children}
      </button>
    )
  }
)
Button.displayName = "Button"

export { Button, buttonVariants }