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

import type { Customer } from "../columns";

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

interface CustomerLedgerResponse {
  customer: Customer;
  openingBalance: number;
  transactions: LedgerTransaction[];
  closingBalance: number;
}

/* =========================================================
   Constants
   ========================================================= */

const STATUS_STYLES: Record<Customer["status"], string> = {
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

function formatCurrency(value: number | string | null | undefined) {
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
   * For YYYY-MM-DD values, construct the date locally so the
   * browser timezone does not move the date backwards/forwards.
   */
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split("-").map(Number);

    return new Date(year, month - 1, day).toLocaleDateString(
      undefined,
      {
        year: "numeric",
        month: "short",
        day: "2-digit",
      }
    );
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
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getDefaultFromDate() {
  const date = new Date();

  date.setMonth(date.getMonth() - 1);

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

/**
 * Extract a useful API error.
 *
 * apiFetch may return:
 * - Response
 * - JSON object
 *
 * Therefore we handle both.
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
        return text || `${fallback} (${response.status})`;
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

    return body.error || body.message || fallback;
  }

  return fallback;
}

/* =========================================================
   Page
   ========================================================= */

export default function CustomerDetailPage() {
  const params = useParams();
  const router = useRouter();

  const customerId = String(params.id);

  /* -------------------------------------------------------
     Customer
     ------------------------------------------------------- */

  const [customer, setCustomer] =
    useState<Customer | null>(null);

  const [loadingCustomer, setLoadingCustomer] =
    useState(true);

  const [customerError, setCustomerError] =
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
     Fetch Customer
     ======================================================= */

  const fetchCustomer = useCallback(async () => {
    if (!customerId || customerId === "undefined") {
      setCustomerError("Invalid customer ID.");
      setLoadingCustomer(false);
      return;
    }

    try {
      setLoadingCustomer(true);
      setCustomerError(null);

      const response = await apiFetch(
        `/customers/${customerId}`
      );
      /*
       * IMPORTANT:
       * Do not immediately cast to Response before checking
       * what apiFetch actually returned.
       */

      if (response instanceof Response) {
        if (!response.ok) {
          const message = await extractApiError(
            response,
            "Failed to fetch customer"
          );

          throw new Error(message);
        }

        const data = await response.json();

        setCustomer(data);
      } else {
        /*
         * If apiFetch already parses JSON.
         */
        setCustomer(response as Customer);
      }
    } catch (error) {
      console.error(
        "Failed to fetch customer:",
        error
      );

      const message =
        error instanceof Error
          ? error.message
          : "Unable to load customer details.";

      setCustomerError(message);

      toast.add({
        type: "error",
        description: message,
      });
    } finally {
      setLoadingCustomer(false);
    }
  }, [customerId]);

  /* =======================================================
     Fetch Ledger
     ======================================================= */

  const fetchLedger = useCallback(async () => {
    if (!customerId || customerId === "undefined") {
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

      const query = new URLSearchParams();

      query.set("fromDate", fromDate);
      query.set("toDate", toDate);

      const response = await apiFetch(
        `/customers/${customerId}/ledger?${query.toString()}`
      );

      if (response instanceof Response) {
        if (!response.ok) {
          const message = await extractApiError(
            response,
            "Failed to fetch customer ledger"
          );

          throw new Error(message);
        }

        const data =
          (await response.json()) as CustomerLedgerResponse;

       // setCustomer(data.customer);

        setOpeningBalance(
          Number(data.openingBalance || 0)
        );

        setLedger(
          Array.isArray(data.transactions)
            ? data.transactions
            : []
        );

        setClosingBalance(
          Number(data.closingBalance || 0)
        );
      } else {
        const data =
          response as CustomerLedgerResponse;

        //setCustomer(data.customer);

        setOpeningBalance(
          Number(data.openingBalance || 0)
        );

        setLedger(
          Array.isArray(data.transactions)
            ? data.transactions
            : []
        );

        setClosingBalance(
          Number(data.closingBalance || 0)
        );
      }
    } catch (error) {
      console.error(
        "Failed to fetch customer ledger:",
        error
      );

      const message =
        error instanceof Error
          ? error.message
          : "Failed to fetch customer ledger.";

      setLedgerError(message);

      toast.add({
        type: "error",
        description: message,
      });
    } finally {
      setLoadingLedger(false);
    }
  }, [customerId, fromDate, toDate]);

  /* =======================================================
     Initial customer fetch
     ======================================================= */

  useEffect(() => {
    fetchCustomer();
  }, [fetchCustomer]);

  /* =======================================================
     Initial ledger fetch
     
     We deliberately DO NOT depend on `customer`.
     This prevents a customer state update from triggering
     another ledger request.
     ======================================================= */

  useEffect(() => {
    if (!loadingCustomer) {
      fetchLedger();
    }
  }, [loadingCustomer, fetchLedger]);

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
     Loading Customer
     ======================================================= */

  if (loadingCustomer) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  /* =======================================================
     Customer Error
     ======================================================= */

  if (customerError || !customer) {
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
                {customerError ||
                  "Customer not found"}
              </p>

              <p className="mt-2 text-sm text-muted-foreground">
                Customer ID: {customerId}
              </p>

              <Button
                className="mt-4"
                onClick={fetchCustomer}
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
              {customer.customer_name}
            </h1>

            <p className="text-sm text-muted-foreground">
              Customer{" "}
              <span className="font-mono">
                {customer.customer_code}
              </span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">

          <Button
            variant="outline"
            onClick={() =>
              router.push(
                `/admin/customers/${customer.id}/edit`
              )
            }
          >
            <Pencil className="mr-2 h-4 w-4" />
            Edit Customer
          </Button>

          <Button onClick={handlePrint}>
            <Printer className="mr-2 h-4 w-4" />
            Print Ledger
          </Button>
        </div>
      </div>

      {/* ===================================================
          PRINT HEADER
          =================================================== */}

      <div className="hidden print:block">

        <div className="border-b pb-4">

          <h1 className="text-2xl font-bold">
            CUSTOMER STATEMENT
          </h1>

          <div className="mt-4 grid grid-cols-2 gap-2 text-sm">

            <div>
              <strong>Customer:</strong>{" "}
              {customer.customer_name}
            </div>

            <div>
              <strong>Customer Code:</strong>{" "}
              {customer.customer_code}
            </div>

            <div>
              <strong>Period:</strong>{" "}
              {formatDate(fromDate)} –{" "}
              {formatDate(toDate)}
            </div>

            {customer.tax_number && (
              <div>
                <strong>Tax ID:</strong>{" "}
                {customer.tax_number}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ===================================================
          CUSTOMER DETAILS
          =================================================== */}

      <Card className="print:hidden">

        <CardHeader>

          <div className="flex items-center justify-between">

            <CardTitle>
              Customer Details
            </CardTitle>

            <Badge
              variant="outline"
              className={
                STATUS_STYLES[customer.status]
              }
            >
              {customer.status}
            </Badge>
          </div>
        </CardHeader>

        <CardContent>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">

            {/* Customer */}

            <div className="flex gap-3">

              <UserRound className="mt-0.5 h-4 w-4 text-muted-foreground" />

              <div>
                <p className="text-xs text-muted-foreground">
                  Customer
                </p>

                <p className="font-medium">
                  {customer.customer_name}
                </p>

                <p className="font-mono text-xs text-muted-foreground">
                  {customer.customer_code}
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
                  {customer.phone || "—"}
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
                  {customer.email || "—"}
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
                  {customer.address || "—"}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-6 grid gap-4 border-t pt-6 md:grid-cols-3">

            <div>
              <p className="text-xs text-muted-foreground">
                Credit Limit
              </p>

              <p className="text-lg font-semibold">
                {formatCurrency(
                  customer.credit_limit
                )}
              </p>
            </div>

            <div>
              <p className="text-xs text-muted-foreground">
                Credit Days
              </p>

              <p className="text-lg font-semibold">
                {customer.credit_days ?? 0}
              </p>
            </div>

            <div>
              <p className="text-xs text-muted-foreground">
                Receivable Account
              </p>

              <p className="font-mono text-sm">
                {customer.receivable_account_id ||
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
                Customer Ledger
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
                disabled={loadingLedger}
              >
                <Printer className="mr-2 h-4 w-4" />
                Print
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent>

          {/* =================================================
              PRINT PERIOD
              ================================================= */}

          <div className="mb-4 hidden print:block">

            <p className="text-sm">
              <strong>Period:</strong>{" "}
              {formatDate(fromDate)} –{" "}
              {formatDate(toDate)}
            </p>
          </div>

          {/* =================================================
              LEDGER ERROR
              ================================================= */}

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

          {/* =================================================
              OPENING BALANCE
              ================================================= */}

          <div className="mb-4 flex items-center justify-between rounded-lg border bg-muted/30 px-4 py-3">

            <span className="text-sm font-medium">
              Opening Balance
            </span>

            <span className="font-semibold tabular-nums">
              {formatCurrency(openingBalance)}
            </span>
          </div>

          {/* =================================================
              TABLE
              ================================================= */}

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
                  ledger.map((transaction) => (
                    <tr
                      key={
                        transaction.journal_entry_line_id
                      }
                      className="border-b last:border-0 hover:bg-muted/20"
                    >

                      <td className="whitespace-nowrap px-4 py-3">
                        {formatDate(transaction.date)}
                      </td>

                      <td className="px-4 py-3 font-mono text-xs">
                        {transaction.reference || "—"}
                      </td>

                      <td className="px-4 py-3">
                        {transaction.particulars || "—"}
                      </td>

                      <td className="px-4 py-3 text-right tabular-nums">
                        {Number(transaction.debit || 0) !== 0
                          ? formatCurrency(transaction.debit)
                          : "—"}
                      </td>

                      <td className="px-4 py-3 text-right tabular-nums">
                        {Number(transaction.credit || 0) !== 0
                          ? formatCurrency(transaction.credit)
                          : "—"}
                      </td>

                      <td className="px-4 py-3 text-right font-medium tabular-nums">
                        {formatCurrency(
                          transaction.balance
                        )}
                      </td>
                    </tr>
                  ))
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
                      {formatCurrency(totals.debit)}
                    </td>

                    <td className="px-4 py-3 text-right tabular-nums">
                      {formatCurrency(totals.credit)}
                    </td>

                    <td className="px-4 py-3 text-right tabular-nums">
                      {formatCurrency(closingBalance)}
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>

          {/* =================================================
              CLOSING BALANCE
              ================================================= */}

          <div className="mt-4 flex items-center justify-between rounded-lg border px-4 py-4">

            <span className="font-semibold">
              Closing Balance
            </span>

            <span className="text-lg font-bold tabular-nums">
              {formatCurrency(closingBalance)}
            </span>
          </div>

          {/* =================================================
              PRINT FOOTER
              ================================================= */}

          <div className="mt-8 hidden border-t pt-4 print:block">

            <div className="grid grid-cols-2 gap-8 text-sm">

              <div>
                <p className="font-medium">
                  Customer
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