import { api } from "./api";

export type SavedAddress = {
  id: string;
  label: string;
  address: string;
  is_default: boolean;
};

export const fetchAddresses = () => api<SavedAddress[]>("/addresses");

export const saveAddress = (d: { label: string; address: string; make_default?: boolean }) =>
  api<SavedAddress>("/addresses", { method: "POST", body: JSON.stringify(d) });

export const updateAddress = (
  id: string,
  d: Partial<{ label: string; address: string; make_default: boolean }>
) =>
  api<SavedAddress>(`/addresses/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(d),
  });

export const deleteAddress = (id: string) =>
  api<{ deleted: boolean }>(`/addresses/${encodeURIComponent(id)}`, { method: "DELETE" });