import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "../../lib/utils"
import { SearchInput } from "./input"
import { Button } from "./button"

const tableVariants = cva(
  "w-full bg-white dark:bg-gray-800 rounded-2xl overflow-hidden shadow-card border border-gray-200 dark:border-gray-700",
  {
    variants: {
      variant: {
        default: "",
        premium: "shadow-premium",
        minimal: "shadow-sm border-0"
      }
    },
    defaultVariants: {
      variant: "default"
    }
  }
)

const Table = React.forwardRef<
  HTMLTableElement,
  React.HTMLAttributes<HTMLTableElement> & VariantProps<typeof tableVariants>
>(({ className, variant, ...props }, ref) => (
  <div className={cn(tableVariants({ variant }))}>
    <table
      ref={ref}
      className={cn("w-full table-auto", className)}
      role="table"
      {...props}
    />
  </div>
))
Table.displayName = "Table"

const TableHeader = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...props }, ref) => (
  <thead
    ref={ref}
    className={cn("bg-gray-50 dark:bg-gray-700", className)}
    {...props}
  />
))
TableHeader.displayName = "TableHeader"

const TableBody = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...props }, ref) => (
  <tbody
    ref={ref}
    className={cn("divide-y divide-gray-200 dark:divide-gray-700", className)}
    {...props}
  />
))
TableBody.displayName = "TableBody"

const TableFooter = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...props }, ref) => (
  <tfoot
    ref={ref}
    className={cn("bg-gray-50 dark:bg-gray-700 font-medium", className)}
    {...props}
  />
))
TableFooter.displayName = "TableFooter"

const TableRow = React.forwardRef<
  HTMLTableRowElement,
  React.HTMLAttributes<HTMLTableRowElement>
>(({ className, ...props }, ref) => (
  <tr
    ref={ref}
    className={cn(
      "hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors duration-200",
      className
    )}
    {...props}
  />
))
TableRow.displayName = "TableRow"

const TableHead = React.forwardRef<
  HTMLTableCellElement,
  React.ThHTMLAttributes<HTMLTableCellElement>
>(({ className, ...props }, ref) => (
  <th
    ref={ref}
    className={cn(
      "px-6 py-5 text-left text-sm font-bold text-gray-700 dark:text-gray-300",
      className
    )}
    {...props}
  />
))
TableHead.displayName = "TableHead"

const TableCell = React.forwardRef<
  HTMLTableCellElement,
  React.TdHTMLAttributes<HTMLTableCellElement>
>(({ className, ...props }, ref) => (
  <td
    ref={ref}
    className={cn(
      "px-6 py-5 text-sm text-gray-900 dark:text-gray-100",
      className
    )}
    {...props}
  />
))
TableCell.displayName = "TableCell"

// Badge component for status indicators
interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "success" | "warning" | "error" | "info" | "default"
}

const Badge = React.forwardRef<HTMLSpanElement, BadgeProps>(
  ({ className, variant = "default", ...props }, ref) => {
    const variants = {
      success: "bg-green-100 text-green-700 border-green-200",
      warning: "bg-orange-100 text-orange-700 border-orange-200",
      error: "bg-red-100 text-red-700 border-red-200",
      info: "bg-blue-100 text-blue-700 border-blue-200",
      default: "bg-gray-100 text-gray-700 border-gray-200"
    }

    return (
      <span
        ref={ref}
        className={cn(
          "inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border",
          variants[variant],
          className
        )}
        {...props}
      />
    )
  }
)
Badge.displayName = "Badge"

// Premium Table with built-in features
interface Column<T> {
  key: keyof T | string
  label: string
  sortable?: boolean
  render?: (value: any, row: T) => React.ReactNode
  className?: string
}

interface PremiumTableProps<T> {
  data: T[]
  columns: Column<T>[]
  searchable?: boolean
  searchPlaceholder?: string
  exportable?: boolean
  onExport?: () => void
  onSearch?: (query: string) => void
  onRowClick?: (row: T) => void
  loading?: boolean
  emptyMessage?: string
  className?: string
}

const PremiumTable = React.memo(function PremiumTable<T extends Record<string, any>>({
  data,
  columns,
  searchable = false,
  searchPlaceholder = "Search...",
  exportable = false,
  onExport,
  onSearch,
  onRowClick,
  loading = false,
  emptyMessage = "No data available",
  className
}: PremiumTableProps<T>) {
  const [searchTerm, setSearchTerm] = React.useState("")
  const [sortConfig, setSortConfig] = React.useState<{
    key: string
    direction: 'asc' | 'desc'
  } | null>(null)

  // Filter data based on search term
  const filteredData = React.useMemo(() => {
    if (!searchTerm) return data
    
    return data.filter(row =>
      Object.values(row).some(value =>
        String(value).toLowerCase().includes(searchTerm.toLowerCase())
      )
    )
  }, [data, searchTerm])

  // Sort data
  const sortedData = React.useMemo(() => {
    if (!sortConfig) return filteredData

    return [...filteredData].sort((a, b) => {
      const aValue = a[sortConfig.key]
      const bValue = b[sortConfig.key]

      if (aValue < bValue) {
        return sortConfig.direction === 'asc' ? -1 : 1
      }
      if (aValue > bValue) {
        return sortConfig.direction === 'asc' ? 1 : -1
      }
      return 0
    })
  }, [filteredData, sortConfig])

  const handleSort = (key: string) => {
    let direction: 'asc' | 'desc' = 'asc'
    
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc'
    }
    
    setSortConfig({ key, direction })
  }

  if (loading) {
    return (
      <div className={cn(tableVariants({ variant: "default" }), className)}>
        <div className="p-8 space-y-4">
          {/* Header bar skeleton */}
          <div className="flex justify-between items-center">
            <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-32 skeleton" />
            <div className="flex space-x-3">
              {searchable && <div className="h-10 bg-gray-200 dark:bg-gray-700 rounded w-64 skeleton" />}
              {exportable && <div className="h-10 bg-gray-200 dark:bg-gray-700 rounded w-24 skeleton" />}
            </div>
          </div>
          
          {/* Table skeleton */}
          <div className="space-y-2">
            {/* Header row */}
            <div className="flex space-x-4 p-4 bg-gray-50 dark:bg-gray-700">
              {columns.map((_, index) => (
                <div key={index} className="h-4 bg-gray-200 dark:bg-gray-600 rounded flex-1 skeleton" />
              ))}
            </div>
            
            {/* Data rows */}
            {Array.from({ length: 5 }).map((_, index) => (
              <div key={index} className="flex space-x-4 p-4">
                {columns.map((_, colIndex) => (
                  <div key={colIndex} className="h-4 bg-gray-200 dark:bg-gray-700 rounded flex-1 skeleton" />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className={cn(tableVariants({ variant: "default" }), className)}>
      {/* Table Header Bar */}
      {(searchable || exportable) && (
        <div className="p-6 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
          <div className="flex justify-between items-center">
            <h3 className="text-xl font-bold text-gray-900 dark:text-white">
              Data Table
            </h3>
            <div className="flex items-center space-x-3">
              {searchable && (
                <SearchInput
                  placeholder={searchPlaceholder}
                  onSearch={(query) => {
                    setSearchTerm(query);
                    onSearch?.(query);
                  }}
                  className="w-64"
                />
              )}
              {exportable && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onExport}
                  icon={
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                  }
                >
                  Export
                </Button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Table */}
      <table className="w-full">
        <TableHeader>
          <TableRow>
            {columns.map((column) => (
              <TableHead
                key={String(column.key)}
                className={cn(
                  column.sortable && "cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600 select-none focus:outline-none focus:ring-2 focus:ring-purple-600",
                  column.className
                )}
                onClick={() => column.sortable && handleSort(String(column.key))}
                onKeyDown={column.sortable ? (e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    handleSort(String(column.key))
                  }
                } : undefined}
                tabIndex={column.sortable ? 0 : undefined}
                role={column.sortable ? "button" : undefined}
                aria-sort={column.sortable && sortConfig?.key === column.key 
                  ? sortConfig.direction === 'asc' ? 'ascending' : 'descending'
                  : column.sortable ? 'none' : undefined
                }
                aria-label={column.sortable ? `Sort by ${column.label}` : undefined}
              >
                <div className="flex items-center space-x-2">
                  <span>{column.label}</span>
                  {column.sortable && (
                    <div className="flex flex-col" aria-hidden="true">
                      <svg
                        className={cn(
                          "w-3 h-3 transition-colors",
                          sortConfig?.key === column.key && sortConfig.direction === 'asc'
                            ? "text-purple-600"
                            : "text-gray-400"
                        )}
                        fill="currentColor"
                        viewBox="0 0 20 20"
                        aria-hidden="true"
                      >
                        <path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" />
                      </svg>
                    </div>
                  )}
                </div>
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {sortedData.length === 0 ? (
            <TableRow>
              <TableCell colSpan={columns.length} className="text-center py-12">
                <div className="text-gray-500 dark:text-gray-400">
                  <svg className="mx-auto h-12 w-12 mb-4 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                  </svg>
                  <p className="text-sm">{emptyMessage}</p>
                </div>
              </TableCell>
            </TableRow>
          ) : (
            sortedData.map((row, index) => (
              <TableRow
                key={index}
                className={onRowClick ? "cursor-pointer focus:outline-none focus:bg-gray-100 dark:focus:bg-gray-700" : ""}
                onClick={() => onRowClick?.(row)}
                onKeyDown={onRowClick ? (e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    onRowClick(row)
                  }
                } : undefined}
                tabIndex={onRowClick ? 0 : undefined}
                role={onRowClick ? "button" : undefined}
                aria-label={onRowClick ? `View details for row ${index + 1}` : undefined}
              >
                {columns.map((column) => (
                  <TableCell key={String(column.key)} className={column.className}>
                    {column.render
                      ? column.render(row[column.key], row)
                      : String(row[column.key] || '-')}
                  </TableCell>
                ))}
              </TableRow>
            ))
          )}
        </TableBody>
      </table>
    </div>
  )
}) as <T extends Record<string, any>>(props: PremiumTableProps<T>) => React.ReactElement

export {
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableCell,
  Badge,
  PremiumTable
}