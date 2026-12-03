import type { Draft, Ticket } from "./types";
export function blank(): Draft {
  return {
    customer_id: "",
    customer_email: "",
    customer_name: "",
    subject: "",
    description: "",
    category: "other",
    priority: "medium",
    status: "new",
    assigned_to: null,
    tags: [],
    metadata: { source: "web_form", browser: "", device_type: "desktop" },
    auto_classify: true,
  };
}
export function toDraft(t: Ticket): Draft {
  const {
    customer_id,
    customer_email,
    customer_name,
    subject,
    description,
    category,
    priority,
    status,
    assigned_to,
    tags,
    metadata,
  } = t;
  return {
    customer_id,
    customer_email,
    customer_name,
    subject,
    description,
    category,
    priority,
    status,
    assigned_to,
    tags: [...tags],
    metadata: { ...metadata },
    auto_classify: false,
  };
}
