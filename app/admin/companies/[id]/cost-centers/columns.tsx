"use client"

import { createColumnHelper } from "@tanstack/react-table"
import {
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  Pencil,
  Power,
  PowerOff,
  Trash2,
  Loader2,
} from "lucide-react"

import { type DataTableFeatures } from "@/components/data-table-features"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

export type CostCenter = {
  id: number
  companyId: number
  code: string
  name: string
  is_active: boolean
  createdAt: string
  updatedAt: string
}

export interface CostCenterColumnActions {
  onEdit: (costCenter: CostCenter) => void
  onToggleStatus: (costCenter: CostCenter) => void
  onDelete: (costCenter: CostCenter) => void
  actionLoadingId: number | null
}

const columnHelper = createColumnHelper<DataTableFeatures, CostCenter>()

function SortableHeader({ label, column }: { label: string; column: any }) {
  const sorted = column.getIsSorted?.()
  return (
    <Button
      variant="ghost"
      size="sm"
      className="-ml-3 h-8 gap-1.5 font-medium text-muted-foreground hover:text-foreground"
      onClick={() => column.toggleSorting?.(sorted === "asc")}
    >
      {label}
      {sorted === "asc" ? (
        <ArrowUp className="h-3.5 w-3.5" />
      ) : sorted === "desc" ? (
        <ArrowDown className="h-3.5 w-3.5" />
      ) : (
        <ArrowUpDown className="h-3.5 w-3.5 opacity-40" />
      )}
    </Button>
  )
}

export function getColumns(actions: CostCenterColumnActions) {
  return columnHelper.columns([
    columnHelper.display({
      id: "select",
      header: ({ table }) => {
        const isAll = table.getIsAllPageRowsSelected()
        const isSome = table.getIsSomePageRowsSelected()
        return (
          <Checkbox
            checked={isAll}
            indeterminate={isSome && !isAll}
            onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
            aria-label="Select all"
          />
        )
      },
      cell: ({ row }) => (
        <Checkbox
          checked={row.getIsSelected()}
          onCheckedChange={(value) => row.toggleSelected(!!value)}
          aria-label="Select row"
        />
      ),
    }),

    columnHelper.accessor("is_active", {
      header: "Status",
      cell: ({ getValue }) => {
        const active = getValue() !== false
        return (
          <Badge
            variant="outline"
            className={
              active
                ? "gap-1.5 border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-400"
                : "gap-1.5 border-zinc-200 bg-zinc-50 text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900"
            }
          >
            <span className={`h-1.5 w-1.5 rounded-full ${active ? "bg-emerald-500" : "bg-zinc-400"}`} />
            {active ? "Active" : "Inactive"}
          </Badge>
        )
      },
    }),

    columnHelper.accessor("code", {
      header: ({ column }) => <SortableHeader label="Code" column={column} />,
      sortFn: "text",
      cell: ({ getValue }) => (
        <Badge variant="secondary" className="font-mono">
          {getValue()}
        </Badge>
      ),
    }),

    columnHelper.accessor("name", {
      header: ({ column }) => <SortableHeader label="Name" column={column} />,
      sortFn: "text",
      cell: ({ getValue }) => <span className="font-medium">{getValue()}</span>,
    }),

    columnHelper.display({
      id: "actions",
      header: () => <span className="sr-only">Actions</span>,
      cell: ({ row }) => {
        const costCenter = row.original
        const isLoading = actions.actionLoadingId === costCenter.id
        const active = costCenter.is_active !== false
        return (
          <div className="flex items-center justify-end gap-1">
            <Tooltip>
              <TooltipTrigger>
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => actions.onEdit(costCenter)}>
                  <Pencil className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Edit cost center</TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger>
                <Button
                  variant="ghost"
                  size="icon"
                  className={`h-8 w-8 ${
                    active ? "text-destructive hover:text-destructive" : "text-emerald-600 hover:text-emerald-600"
                  }`}
                  disabled={isLoading}
                  onClick={() => actions.onToggleStatus(costCenter)}
                >
                  {isLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : active ? (
                    <PowerOff className="h-4 w-4" />
                  ) : (
                    <Power className="h-4 w-4" />
                  )}
                </Button>
              </TooltipTrigger>
              <TooltipContent>{active ? "Deactivate" : "Activate"}</TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-destructive hover:text-destructive"
                  onClick={() => actions.onDelete(costCenter)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Delete cost center</TooltipContent>
            </Tooltip>
          </div>
        )
      },
    }),
  ])
}