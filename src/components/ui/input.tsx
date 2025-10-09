import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "../../lib/utils"

const inputVariants = cva(
  "flex w-full bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 text-gray-900 dark:text-white placeholder:text-gray-500 dark:placeholder:text-gray-400 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-purple-600 focus:border-transparent disabled:cursor-not-allowed disabled:opacity-50",
  {
    variants: {
      variant: {
        default: "rounded-xl px-5 py-4",
        ghost: "border-0 bg-transparent px-3 py-2 focus:ring-1",
        search: "rounded-xl px-10 py-3 bg-white dark:bg-gray-800 shadow-sm"
      },
      size: {
        sm: "h-9 px-3 py-2 text-sm",
        default: "h-12 px-5 py-4 text-base",
        lg: "h-14 px-6 py-4 text-lg"
      }
    },
    defaultVariants: {
      variant: "default",
      size: "default"
    }
  }
)

export interface InputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'>,
    Omit<VariantProps<typeof inputVariants>, 'size'> {
  inputSize?: 'sm' | 'default' | 'lg'
  icon?: React.ReactNode
  error?: string
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, variant, inputSize, type, icon, error, ...props }, ref) => {
    const inputId = React.useId()
    const errorId = error ? `${inputId}-error` : undefined
    
    return (
      <div className="relative">
        {icon && (
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-400" aria-hidden="true">
            {icon}
          </div>
        )}
        <input
          type={type}
          className={cn(
            inputVariants({ variant, size: inputSize }),
            icon && "pl-10",
            error && "border-red-500 focus:ring-red-500",
            className
          )}
          ref={ref}
          aria-invalid={error ? 'true' : 'false'}
          aria-describedby={errorId}
          {...props}
        />
        {error && (
          <p 
            id={errorId}
            className="mt-2 text-sm text-red-600 dark:text-red-400 animate-slide-up"
            role="alert"
            aria-live="polite"
          >
            {error}
          </p>
        )}
      </div>
    )
  }
)
Input.displayName = "Input"

export const Label = React.forwardRef<
  HTMLLabelElement,
  React.LabelHTMLAttributes<HTMLLabelElement>
>(({ className, ...props }, ref) => (
  <label
    ref={ref}
    className={cn(
      "text-sm font-semibold leading-none text-gray-700 dark:text-gray-300 mb-2 block",
      className
    )}
    {...props}
  />
))
Label.displayName = "Label"

interface FormFieldProps {
  label: string
  error?: string
  required?: boolean
  children: React.ReactNode
}

export const FormField = React.forwardRef<HTMLDivElement, FormFieldProps>(
  ({ label, error, required, children }, ref) => {
    const fieldId = React.useId()
    
    return (
      <div ref={ref} className="space-y-2">
        <Label htmlFor={fieldId}>
          {label}
          {required && <span className="text-red-500 ml-1" aria-label="required">*</span>}
        </Label>
        <div>
          {children}
        </div>
      </div>
    )
  }
)
FormField.displayName = "FormField"

interface SearchInputProps extends Omit<InputProps, 'icon' | 'variant'> {
  onSearch?: (value: string) => void
  debounceMs?: number
}

export const SearchInput = React.forwardRef<HTMLInputElement, SearchInputProps>(
  ({ onSearch, debounceMs = 300, ...props }, ref) => {
    const [value, setValue] = React.useState("")
    const timeoutRef = React.useRef<NodeJS.Timeout | null>(null)

    React.useEffect(() => {
      if (onSearch && value !== props.value) {
        if (timeoutRef.current) {
          clearTimeout(timeoutRef.current)
        }
        timeoutRef.current = setTimeout(() => {
          onSearch(value)
        }, debounceMs)
      }
      return () => {
        if (timeoutRef.current) {
          clearTimeout(timeoutRef.current)
        }
      }
    }, [value, onSearch, debounceMs, props.value])

    return (
      <Input
        ref={ref}
        variant="search"
        icon={
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        }
        value={value}
        onChange={(e) => setValue(e.target.value)}
        role="searchbox"
        aria-label={props['aria-label'] || 'Search'}
        {...props}
      />
    )
  }
)
SearchInput.displayName = "SearchInput"