import { request } from "../../../shared/api/http";
import type {
  Classification,
  Draft,
  ImportFormat,
  Summary,
  Ticket,
  TicketFilters,
} from "../model/types";

export const ticketApi = {
  list(filters: TicketFilters) {
    return request<Ticket[]>("/tickets?" + new URLSearchParams(filters));
  },
  get(id: string) {
    return request<Ticket>("/tickets/" + id);
  },
  create(draft: Draft) {
    return request<Ticket>("/tickets", "POST", draft);
  },
  update(id: string, draft: Draft) {
    return request<Ticket>("/tickets/" + id, "PUT", draft);
  },
  remove(id: string) {
    return request<void>("/tickets/" + id, "DELETE");
  },
  classify(id: string) {
    return request<Classification>("/tickets/" + id + "/auto-classify", "POST");
  },
  import(file: File, format: ImportFormat, autoClassify: boolean) {
    const data = new FormData();
    data.append("file", file);
    const query = new URLSearchParams({
      format,
      auto_classify: String(autoClassify),
    });
    return request<Summary>("/tickets/import?" + query, "POST", data);
  },
};
