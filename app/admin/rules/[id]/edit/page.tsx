// app/admin/rules/[id]/edit/page.tsx
"use client";

import { useEffect, useState, use } from "react";
import { apiFetch } from "@/lib/api";
import { toast } from "@/components/ui/toast";
import { RuleForm, AccountingRuleData } from "../../_components/rule-form";
import { Loader2 } from "lucide-react";

export default function EditRulePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [ruleData, setRuleData] = useState<AccountingRuleData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchRule() {
      try {
        setIsLoading(true);
        const data = await apiFetch<AccountingRuleData>(`/rules/${id}`);
        setRuleData(data);
      } catch (err: any) {
        toast.add({
          type: "error",
          description: err.message || "Failed to fetch rule details.",
        });
      } finally {
        setIsLoading(false);
      }
    }
    fetchRule();
  }, [id]);

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center gap-2 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
        Loading Rule Configuration...
      </div>
    );
  }

  if (!ruleData) {
    return (
      <div className="py-12 text-center text-muted-foreground">
        Rule not found or could not be loaded.
      </div>
    );
  }

  return <RuleForm initialData={ruleData} isEdit={true} />;
}