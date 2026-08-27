"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Printer,
  RefreshCw,
  UserRound,
} from "lucide-react";

import { apiFetch } from "@/lib/api";
import { toast } from "@/components/ui/toast";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";

import type { Supplier } from "../columns";

/* =========================================================
   Types
   ========================================================= */

interface LedgerTransaction {
  journal_entry_id: number;
  journal_entry_line_id: number;

  date: string;
  reference: string | null;
  particulars: string | null;

  debit: number;
  credit: number;
  balance: number;
}

interface SupplierLedgerResponse {
  supplier: Supplier;
  openingBalance: number;
  transactions: LedgerTransaction[];
  closingBalance: number;
}

/* =========================================================
   Constants
   ========================================================= */

const STATUS_STYLES: Record<Supplier["status"], string> = {
  ACTIVE:
    "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",

  BLOCKED:
    "bg-red-500/10 text-red-600 border-red-500/20",

  INACTIVE:
    "bg-zinc-500/10 text-zinc-500 border-zinc-500/20",
};

/* =========================================================
   Helpers
   ========================================================= */

function formatCurrency(
  value: number | string | null | undefined
) {
  return Number(value || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatDate(value: string | null | undefined) {
  if (!value) {
    return "—";
  }

  /*
   * YYYY-MM-DD values are constructed locally to prevent
   * browser timezone conversion from changing the date.
   */
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value
      .split("-")
      .map(Number);

    return new Date(
      year,
      month - 1,
      day
    ).toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "2-digit",
    });
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "2-digit",
  });
}

function getToday() {
  const date = new Date();

  const year = date.getFullYear();

  const month = String(
    date.getMonth() + 1
  ).padStart(2, "0");

  const day = String(
    date.getDate()
  ).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getDefaultFromDate() {
  const date = new Date();

  date.setMonth(
    date.getMonth() - 1
  );

  const year = date.getFullYear();

  const month = String(
    date.getMonth() + 1
  ).padStart(2, "0");

  const day = String(
    date.getDate()
  ).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

/**
 * Extract a useful API error.
 *
 * apiFetch may return:
 * - Response
 * - already parsed JSON
 */
async function extractApiError(
  response: unknown,
  fallback: string
): Promise<string> {
  if (!response) {
    return fallback;
  }

  if (response instanceof Response) {
    try {
      const text = await response.text();

      if (!text) {
        return fallback;
      }

      try {
        const body = JSON.parse(text);

        return (
          body?.error ||
          body?.message ||
          `${fallback} (${response.status})`
        );
      } catch {
        return (
          text ||
          `${fallback} (${response.status})`
        );
      }
    } catch {
      return `${fallback} (${response.status})`;
    }
  }

  if (typeof response === "object") {
    const body = response as {
      error?: string;
      message?: string;
    };

    return (
      body.error ||
      body.message ||
      fallback
    );
  }

  return fallback;
}

/* =========================================================
   Page
   ========================================================= */

export default function SupplierDetailPage() {
  const params = useParams();
  const router = useRouter();

  const supplierId = String(params.id);

  /* -------------------------------------------------------
     Supplier
     ------------------------------------------------------- */

  const [supplier, setSupplier] =
    useState<Supplier | null>(null);

  const [loadingSupplier, setLoadingSupplier] =
    useState(true);

  const [supplierError, setSupplierError] =
    useState<string | null>(null);

  /* -------------------------------------------------------
     Ledger
     ------------------------------------------------------- */

  const [ledger, setLedger] =
    useState<LedgerTransaction[]>([]);

  const [openingBalance, setOpeningBalance] =
    useState(0);

  const [closingBalance, setClosingBalance] =
    useState(0);

  const [loadingLedger, setLoadingLedger] =
    useState(false);

  const [ledgerError, setLedgerError] =
    useState<string | null>(null);

  /* -------------------------------------------------------
     Date filters
     ------------------------------------------------------- */

  const [fromDate, setFromDate] =
    useState(getDefaultFromDate);

  const [toDate, setToDate] =
    useState(getToday);

  /* =======================================================
     Fetch Supplier
     ======================================================= */

  const fetchSupplier = useCallback(async () => {
    if (
      !supplierId ||
      supplierId === "undefined"
    ) {
      setSupplierError(
        "Invalid supplier ID."
      );

      setLoadingSupplier(false);

      return;
    }

    try {
      setLoadingSupplier(true);
      setSupplierError(null);

      const response = await apiFetch(
        `/suppliers/${supplierId}`
      );

      if (response instanceof Response) {
        if (!response.ok) {
          const message =
            await extractApiError(
              response,
              "Failed to fetch supplier"
            );

          throw new Error(message);
        }

        const data =
          await response.json();

        setSupplier({
          ...data,
          id: Number(data.id),
          company_id: Number(
            data.company_id
          ),
          payment_terms_days: Number(
            data.payment_terms_days ?? 0
          ),
          payable_account_id:
            data.payable_account_id ===
              null ||
            data.payable_account_id ===
              undefined
              ? null
              : Number(
                  data.payable_account_id
                ),
        });
      } else {
        const data =
          response as Supplier;

        setSupplier({
          ...data,
          id: Number(data.id),
          company_id: Number(
            data.company_id
          ),
          payment_terms_days: Number(
            data.payment_terms_days ?? 0
          ),
          payable_account_id:
            data.payable_account_id ===
              null ||
            data.payable_account_id ===
              undefined
              ? null
              : Number(
                  data.payable_account_id
                ),
        });
      }
    } catch (error) {
      console.error(
        "Failed to fetch supplier:",
        error
      );

      const message =
        error instanceof Error
          ? error.message
          : "Unable to load supplier details.";

      setSupplierError(message);

      toast.add({
        type: "error",
        description: message,
      });
    } finally {
      setLoadingSupplier(false);
    }
  }, [supplierId]);

  /* =======================================================
     Fetch Ledger
     ======================================================= */

  const fetchLedger = useCallback(async () => {
    if (
      !supplierId ||
      supplierId === "undefined"
    ) {
      return;
    }

    if (!fromDate || !toDate) {
      return;
    }

    if (fromDate > toDate) {
      const message =
        "The start date cannot be after the end date.";

      setLedgerError(message);

      toast.add({
        type: "error",
        description: message,
      });

      return;
    }

    try {
      setLoadingLedger(true);
      setLedgerError(null);

      const query =
        new URLSearchParams();

      query.set(
        "fromDate",
        fromDate
      );

      query.set(
        "toDate",
        toDate
      );

      const response =
        await apiFetch(
          `/suppliers/${supplierId}/ledger?${query.toString()}`
        );

      if (response instanceof Response) {
        if (!response.ok) {
          const message =
            await extractApiError(
              response,
              "Failed to fetch supplier ledger"
            );

          throw new Error(message);
        }

        const data =
          (await response.json()) as SupplierLedgerResponse;

        setOpeningBalance(
          Number(
            data.openingBalance || 0
          )
        );

        setLedger(
          Array.isArray(
            data.transactions
          )
            ? data.transactions
            : []
        );

        setClosingBalance(
          Number(
            data.closingBalance || 0
          )
        );
      } else {
        const data =
          response as SupplierLedgerResponse;

        setOpeningBalance(
          Number(
            data.openingBalance || 0
          )
        );

        setLedger(
          Array.isArray(
            data.transactions
          )
            ? data.transactions
            : []
        );

        setClosingBalance(
          Number(
            data.closingBalance || 0
          )
        );
      }
    } catch (error) {
      console.error(
        "Failed to fetch supplier ledger:",
        error
      );

      const message =
        error instanceof Error
          ? error.message
          : "Failed to fetch supplier ledger.";

      setLedgerError(message);

      toast.add({
        type: "error",
        description: message,
      });
    } finally {
      setLoadingLedger(false);
    }
  }, [
    supplierId,
    fromDate,
    toDate,
  ]);

  /* =======================================================
     Initial supplier fetch
     ======================================================= */

  useEffect(() => {
    fetchSupplier();
  }, [fetchSupplier]);

  /* =======================================================
     Initial ledger fetch
     ======================================================= */

  useEffect(() => {
    if (!loadingSupplier) {
      fetchLedger();
    }
  }, [
    loadingSupplier,
    fetchLedger,
  ]);

  /* =======================================================
     Totals
     ======================================================= */

  const totals = useMemo(() => {
    return ledger.reduce(
      (result, transaction) => {
        result.debit += Number(
          transaction.debit || 0
        );

        result.credit += Number(
          transaction.credit || 0
        );

        return result;
      },
      {
        debit: 0,
        credit: 0,
      }
    );
  }, [ledger]);

  /* =======================================================
     Print
     ======================================================= */

  const handlePrint = () => {
    window.print();
  };

  /* =======================================================
     Loading
     ======================================================= */

  if (loadingSupplier) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  /* =======================================================
     Error
     ======================================================= */

  if (
    supplierError ||
    !supplier
  ) {
    return (
      <div className="space-y-4 p-6">

        <Button
          variant="ghost"
          onClick={() => router.back()}
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>

        <Card>
          <CardContent className="flex min-h-[300px] items-center justify-center">

            <div className="max-w-lg text-center">

              <p className="font-medium">
                {supplierError ||
                  "Supplier not found"}
              </p>

              <p className="mt-2 text-sm text-muted-foreground">
                Supplier ID: {supplierId}
              </p>

              <Button
                className="mt-4"
                onClick={fetchSupplier}
              >
                Try again
              </Button>

            </div>

          </CardContent>
        </Card>

      </div>
    );
  }

  /* =======================================================
     Page
     ======================================================= */

  return (
    <div className="space-y-6 p-6">

      {/* ===================================================
          SCREEN HEADER
          =================================================== */}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between print:hidden">

        <div className="flex items-center gap-3">

          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.back()}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>

          <div>

            <h1 className="text-2xl font-semibold tracking-tight">
              {supplier.supplier_name}
            </h1>

            <p className="text-sm text-muted-foreground">
              Supplier{" "}
              <span className="font-mono">
                {supplier.supplier_code}
              </span>
            </p>

          </div>

        </div>

        <div className="flex flex-wrap items-center gap-2">

          <Button
            variant="outline"
            onClick={() =>
              router.push(
                `/admin/suppliers/${supplier.id}/edit`
              )
            }
          >
            <Pencil className="mr-2 h-4 w-4" />
            Edit Supplier
          </Button>

          <Button
            onClick={handlePrint}
          >
            <Printer className="mr-2 h-4 w-4" />
            Print Statement
          </Button>

        </div>

      </div>

      {/* ===================================================
          PRINT HEADER
          =================================================== */}

      <div className="hidden print:block">

        <div className="border-b pb-4">

          <h1 className="text-2xl font-bold">
            SUPPLIER STATEMENT
          </h1>

          <div className="mt-4 grid grid-cols-2 gap-2 text-sm">

            <div>
              <strong>Supplier:</strong>{" "}
              {supplier.supplier_name}
            </div>

            <div>
              <strong>Supplier Code:</strong>{" "}
              {supplier.supplier_code}
            </div>

            <div>
              <strong>Period:</strong>{" "}
              {formatDate(fromDate)} –{" "}
              {formatDate(toDate)}
            </div>

            {supplier.tax_number && (
              <div>
                <strong>Tax ID:</strong>{" "}
                {supplier.tax_number}
              </div>
            )}

          </div>

        </div>

      </div>

      {/* ===================================================
          SUPPLIER DETAILS
          =================================================== */}

      <Card className="print:hidden">

        <CardHeader>

          <div className="flex items-center justify-between">

            <CardTitle>
              Supplier Details
            </CardTitle>

            <Badge
              variant="outline"
              className={
                STATUS_STYLES[
                  supplier.status
                ]
              }
            >
              {supplier.status}
            </Badge>

          </div>

        </CardHeader>

        <CardContent>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">

            {/* Supplier */}

            <div className="flex gap-3">

              <UserRound className="mt-0.5 h-4 w-4 text-muted-foreground" />

              <div>

                <p className="text-xs text-muted-foreground">
                  Supplier
                </p>

                <p className="font-medium">
                  {supplier.supplier_name}
                </p>

                <p className="font-mono text-xs text-muted-foreground">
                  {supplier.supplier_code}
                </p>

              </div>

            </div>

            {/* Phone */}

            <div className="flex gap-3">

              <Phone className="mt-0.5 h-4 w-4 text-muted-foreground" />

              <div>

                <p className="text-xs text-muted-foreground">
                  Phone
                </p>

                <p className="font-medium">
                  {supplier.phone ||
                    "—"}
                </p>

              </div>

            </div>

            {/* Email */}

            <div className="flex gap-3">

              <Mail className="mt-0.5 h-4 w-4 text-muted-foreground" />

              <div>

                <p className="text-xs text-muted-foreground">
                  Email
                </p>

                <p className="font-medium break-all">
                  {supplier.email ||
                    "—"}
                </p>

              </div>

            </div>

            {/* Address */}

            <div className="flex gap-3">

              <MapPin className="mt-0.5 h-4 w-4 text-muted-foreground" />

              <div>

                <p className="text-xs text-muted-foreground">
                  Address
                </p>

                <p className="font-medium">
                  {supplier.address ||
                    "—"}
                </p>

              </div>

            </div>

          </div>

          <div className="mt-6 grid gap-4 border-t pt-6 md:grid-cols-3">

            {/* Payment Terms */}

            <div>

              <p className="text-xs text-muted-foreground">
                Payment Terms
              </p>

              <p className="text-lg font-semibold">
                {supplier.payment_terms_days ??
                  0}{" "}
                days
              </p>

            </div>

            {/* Payable Account */}

            <div>

              <p className="text-xs text-muted-foreground">
                Payable Account
              </p>

              <p className="font-mono text-sm">
                {supplier.payable_account_id ||
                  "—"}
              </p>

            </div>

            {/* Tax Number */}

            <div>

              <p className="text-xs text-muted-foreground">
                Tax Number
              </p>

              <p className="font-medium">
                {supplier.tax_number ||
                  "—"}
              </p>

            </div>

          </div>

        </CardContent>

      </Card>

      {/* ===================================================
          LEDGER
          =================================================== */}

      <Card>

        <CardHeader>

          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">

            <div>

              <CardTitle>
                Supplier Ledger
              </CardTitle>

              <p className="mt-1 text-sm text-muted-foreground">
                Statement of account for the selected period.
              </p>

            </div>

            {/* DATE FILTERS */}

            <div className="flex flex-col gap-2 sm:flex-row sm:items-end print:hidden">

              {/* From */}

              <div>

                <label className="mb-1 block text-xs font-medium">
                  From
                </label>

                <div className="relative">

                  <CalendarDays className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                  <Input
                    type="date"
                    value={fromDate}
                    max={toDate}
                    onChange={(event) =>
                      setFromDate(
                        event.target.value
                      )
                    }
                    className="pl-9"
                  />

                </div>

              </div>

              {/* To */}

              <div>

                <label className="mb-1 block text-xs font-medium">
                  To
                </label>

                <div className="relative">

                  <CalendarDays className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                  <Input
                    type="date"
                    value={toDate}
                    min={fromDate}
                    onChange={(event) =>
                      setToDate(
                        event.target.value
                      )
                    }
                    className="pl-9"
                  />

                </div>

              </div>

              {/* Apply */}

              <Button
                onClick={fetchLedger}
                disabled={
                  loadingLedger ||
                  !fromDate ||
                  !toDate ||
                  fromDate > toDate
                }
              >

                {loadingLedger ? (
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCw className="mr-2 h-4 w-4" />
                )}

                Apply

              </Button>

              {/* Print */}

              <Button
                variant="outline"
                onClick={handlePrint}
                disabled={
                  loadingLedger
                }
              >
                <Printer className="mr-2 h-4 w-4" />
                Print
              </Button>

            </div>

          </div>

        </CardHeader>

        <CardContent>

          {/* PRINT PERIOD */}

          <div className="mb-4 hidden print:block">

            <p className="text-sm">
              <strong>Period:</strong>{" "}
              {formatDate(fromDate)} –{" "}
              {formatDate(toDate)}
            </p>

          </div>

          {/* LEDGER ERROR */}

          {ledgerError && (
            <div className="mb-4 rounded-lg border border-red-500/20 bg-red-500/5 px-4 py-3">

              <p className="text-sm font-medium text-red-600">
                Unable to load ledger
              </p>

              <p className="mt-1 text-sm text-red-600/80">
                {ledgerError}
              </p>

              <Button
                variant="outline"
                size="sm"
                className="mt-3 print:hidden"
                onClick={fetchLedger}
              >
                Try again
              </Button>

            </div>
          )}

          {/* OPENING BALANCE */}

          <div className="mb-4 flex items-center justify-between rounded-lg border bg-muted/30 px-4 py-3">

            <span className="text-sm font-medium">
              Opening Balance
            </span>

            <span className="font-semibold tabular-nums">
              {formatCurrency(
                openingBalance
              )}
            </span>

          </div>

          {/* TABLE */}

          <div className="overflow-x-auto rounded-lg border">

            <table className="w-full text-sm">

              <thead>

                <tr className="border-b bg-muted/40">

                  <th className="px-4 py-3 text-left font-medium">
                    Date
                  </th>

                  <th className="px-4 py-3 text-left font-medium">
                    Reference
                  </th>

                  <th className="px-4 py-3 text-left font-medium">
                    Particulars
                  </th>

                  <th className="px-4 py-3 text-right font-medium">
                    Debit
                  </th>

                  <th className="px-4 py-3 text-right font-medium">
                    Credit
                  </th>

                  <th className="px-4 py-3 text-right font-medium">
                    Balance
                  </th>

                </tr>

              </thead>

              <tbody>

                {loadingLedger ? (
                  <tr>

                    <td
                      colSpan={6}
                      className="h-32 text-center"
                    >
                      <RefreshCw className="mx-auto h-5 w-5 animate-spin text-muted-foreground" />
                    </td>

                  </tr>
                ) : ledger.length === 0 ? (
                  <tr>

                    <td
                      colSpan={6}
                      className="h-32 text-center text-muted-foreground"
                    >
                      No transactions found for this period.
                    </td>

                  </tr>
                ) : (
                  ledger.map(
                    (transaction) => (
                      <tr
                        key={
                          transaction.journal_entry_line_id
                        }
                        className="border-b last:border-0 hover:bg-muted/20"
                      >

                        <td className="whitespace-nowrap px-4 py-3">
                          {formatDate(
                            transaction.date
                          )}
                        </td>

                        <td className="px-4 py-3 font-mono text-xs">
                          {transaction.reference ||
                            "—"}
                        </td>

                        <td className="px-4 py-3">
                          {transaction.particulars ||
                            "—"}
                        </td>

                        <td className="px-4 py-3 text-right tabular-nums">
                          {Number(
                            transaction.debit ||
                              0
                          ) !== 0
                            ? formatCurrency(
                                transaction.debit
                              )
                            : "—"}
                        </td>

                        <td className="px-4 py-3 text-right tabular-nums">
                          {Number(
                            transaction.credit ||
                              0
                          ) !== 0
                            ? formatCurrency(
                                transaction.credit
                              )
                            : "—"}
                        </td>

                        <td className="px-4 py-3 text-right font-medium tabular-nums">
                          {formatCurrency(
                            transaction.balance
                          )}
                        </td>

                      </tr>
                    )
                  )
                )}

              </tbody>

              {ledger.length > 0 && (
                <tfoot>

                  <tr className="border-t bg-muted/40 font-semibold">

                    <td
                      colSpan={3}
                      className="px-4 py-3 text-right"
                    >
                      Period Totals
                    </td>

                    <td className="px-4 py-3 text-right tabular-nums">
                      {formatCurrency(
                        totals.debit
                      )}
                    </td>

                    <td className="px-4 py-3 text-right tabular-nums">
                      {formatCurrency(
                        totals.credit
                      )}
                    </td>

                    <td className="px-4 py-3 text-right tabular-nums">
                      {formatCurrency(
                        closingBalance
                      )}
                    </td>

                  </tr>

                </tfoot>
              )}

            </table>

          </div>

          {/* CLOSING BALANCE */}

          <div className="mt-4 flex items-center justify-between rounded-lg border px-4 py-4">

            <span className="font-semibold">
              Closing Balance
            </span>

            <span className="text-lg font-bold tabular-nums">
              {formatCurrency(
                closingBalance
              )}
            </span>

          </div>

          {/* PRINT FOOTER */}

          <div className="mt-8 hidden border-t pt-4 print:block">

            <div className="grid grid-cols-2 gap-8 text-sm">

              <div>

                <p className="font-medium">
                  Supplier
                </p>

                <p className="mt-8 border-t pt-1">
                  Signature
                </p>

              </div>

              <div>

                <p className="font-medium">
                  Authorized By
                </p>

                <p className="mt-8 border-t pt-1">
                  Signature
                </p>

              </div>

            </div>

          </div>

        </CardContent>

      </Card>

    </div>
  );
}