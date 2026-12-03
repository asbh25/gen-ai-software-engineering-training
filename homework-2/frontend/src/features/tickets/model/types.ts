export type Classification = {
  category: string;
  priority: string;
  confidence: number;
  reasoning: string;
  keywords: string[];
  rule_version: string;
};
export type Draft = {
  customer_id: string;
  customer_email: string;
  customer_name: string;
  subject: string;
  description: string;
  category: string;
  priority: string;
  status: string;
  assigned_to: string | null;
  tags: string[];
  metadata: { source: string; browser: string; device_type: string };
  auto_classify: boolean;
};
export type Ticket = Draft & {
  id: string;
  created_at: string;
  updated_at: string;
  resolved_at: string | null;
  classification: Classification | null;
  manual_override: boolean;
  decisions: unknown[];
};
export type Summary = {
  total: number;
  successful: number;
  failed: number;
  ids: string[];
  errors: { record: number; error: string; fields?: Record<string, string> }[];
};
export type TicketFilters = {
  category: string;
  priority: string;
  status: string;
};
export type ImportFormat = "csv" | "json" | "xml";
