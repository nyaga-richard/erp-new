// app/admin/rules/new/page.tsx
"use client";

import { RuleForm } from "../_components/rule-form";

export default function CreateRulePage() {
  return <RuleForm isEdit={false} />;
}