import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "../../lib/utils"

const cardVariants = cva(
  "bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-card transition-all duration-300 gpu-accelerated",
  {
    variants: {
      variant: {
        default: "rounded-2xl",
        glass: "rounded-2xl backdrop-blur-xl bg-white/10 dark:bg-black/20 border-white/20 dark:border-white/10",
        gradient: "rounded-2xl bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 dark:from-gray-800 dark:via-purple-900/20 dark:to-gray-800",
        flat: "rounded-xl shadow-sm",
        elevated: "rounded-3xl shadow-premium"
      },
      hover: {
        none: "",
        lift: "hover:shadow-card-hover hover:-translate-y-1",
        glow: "hover:shadow-purple-glow hover:-translate-y-1",
        scale: "hover:scale-105"
      },
      padding: {
        none: "p-0",
        sm: "p-4",
        default: "p-6",
        lg: "p-8",
        xl: "p-10"
      }
    },
    defaultVariants: {
      variant: "default",
      hover: "lift",
      padding: "default"
    }
  }
)

const Card = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & VariantProps<typeof cardVariants>
>(({ className, variant, hover, padding, ...props }, ref) => (
  <div
    ref={ref}
    className={cn(cardVariants({ variant, hover, padding, className }))}
    {...props}
  />
))
Card.displayName = "Card"

const CardHeader = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("flex flex-col space-y-1.5", className)}
    {...props}
  />
))
CardHeader.displayName = "CardHeader"

const cardTitleVariants = cva(
  "font-semibold leading-none tracking-tight transition-colors duration-200",
  {
    variants: {
      size: {
        sm: "text-sm",
        default: "text-lg",
        lg: "text-xl",
        xl: "text-2xl"
      },
      gradient: {
        none: "text-gray-900 dark:text-gray-100",
        primary: "text-gradient",
        purple: "bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent"
      }
    },
    defaultVariants: {
      size: "default",
      gradient: "none"
    }
  }
)

const CardTitle = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLHeadingElement> & VariantProps<typeof cardTitleVariants>
>(({ className, size, gradient, ...props }, ref) => (
  <h3
    ref={ref}
    className={cn(cardTitleVariants({ size, gradient, className }))}
    {...props}
  />
))
CardTitle.displayName = "CardTitle"

const CardDescription = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(({ className, ...props }, ref) => (
  <p
    ref={ref}
    className={cn("text-sm text-gray-600 dark:text-gray-400", className)}
    {...props}
  />
))
CardDescription.displayName = "CardDescription"

const CardContent = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div ref={ref} className={cn("pt-0", className)} {...props} />
))
CardContent.displayName = "CardContent"

const CardFooter = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("flex items-center pt-0", className)}
    {...props}
  />
))
CardFooter.displayName = "CardFooter"

// KPI Card Component
interface KPICardProps extends React.HTMLAttributes<HTMLDivElement> {
  icon: React.ReactNode
  value: string | number
  label: string
  color?: "blue" | "purple" | "green" | "orange" | "red" | "indigo"
  trend?: number
  onClick?: () => void
}

const KPICard = React.memo(React.forwardRef<HTMLDivElement, KPICardProps>(
  ({ className, icon, value, label, color = "blue", trend, onClick, ...props }, ref) => {
    const colorClasses = {
      blue: "from-blue-500 to-blue-600 text-blue-600",
      purple: "from-purple-500 to-purple-600 text-purple-600",
      green: "from-green-500 to-green-600 text-green-600",
      orange: "from-orange-500 to-orange-600 text-orange-600",
      red: "from-red-500 to-red-600 text-red-600",
      indigo: "from-indigo-500 to-indigo-600 text-indigo-600"
    }

    return (
      <Card
        ref={ref}
        variant="default"
        hover="lift"
        className={cn(
          "relative overflow-hidden group",
          onClick && "cursor-pointer hover:scale-105 focus:outline-none focus:ring-2 focus:ring-purple-600 focus:ring-offset-2",
          className
        )}
        onClick={onClick}
        role={onClick ? "button" : undefined}
        tabIndex={onClick ? 0 : undefined}
        aria-label={`${label}: ${value}`}
        onKeyDown={onClick ? (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            onClick()
          }
        } : undefined}
        {...props}
      >
        {/* Decorative background element */}
        <div className={cn(
          "absolute -top-4 -right-4 w-32 h-32 rounded-full opacity-5 transition-all duration-500 group-hover:scale-150 bg-gradient-to-br",
          colorClasses[color].split(' ')[0] + ' ' + colorClasses[color].split(' ')[1]
        )} />
        
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div className={cn("text-4xl", colorClasses[color].split(' ')[2])} aria-hidden="true">
              {icon}
            </div>
          </div>
          <div className="text-4xl font-bold text-gray-900 dark:text-white mb-2" aria-hidden="true">
            {value}
          </div>
          <div className="text-sm font-medium text-gray-600 dark:text-gray-400" aria-hidden="true">
            {label}
          </div>
        </CardContent>
      </Card>
    )
  }
))
KPICard.displayName = "KPICard"

export { Card, CardHeader, CardFooter, CardTitle, CardDescription, CardContent, KPICard }