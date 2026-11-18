import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../../api/client";
import type { Product, ProductFields } from "./types";
import { productBody } from "./types";

const PAGE_SIZE = 20;

function fetchProducts(cursor?: string, quantity = "", signal?: AbortSignal) {
  const params = new URLSearchParams({ limit: String(PAGE_SIZE) });
  if (quantity !== "") params.set("quantity", quantity);
  if (cursor) params.set("cursor", cursor);
  return api<{ items: Product[]; nextCursor: string | null }>(
    `/products?${params}`,
    { signal },
  );
}

export function useProducts() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [draftQuantity, setDraftQuantity] = useState("");
  const [appliedQuantity, setAppliedQuantity] = useState("");
  const [cursors, setCursors] = useState<string[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const activeRequest = useRef<AbortController | null>(null);

  const load = useCallback(async (cursor?: string, quantity = "") => {
    activeRequest.current?.abort();
    const controller = new AbortController();
    activeRequest.current = controller;
    setLoading(true);
    setError("");
    try {
      const result = await fetchProducts(cursor, quantity, controller.signal);
      if (activeRequest.current !== controller) return false;
      setProducts(result.items);
      setNextCursor(result.nextCursor);
      return true;
    } catch (cause) {
      if (activeRequest.current === controller)
        setError(
          cause instanceof Error
            ? cause.message
            : "No se pudieron cargar los productos.",
        );
      return false;
    } finally {
      if (activeRequest.current === controller) setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    activeRequest.current = controller;
    fetchProducts(undefined, "", controller.signal)
      .then((result) => {
        if (active && activeRequest.current === controller) {
          setProducts(result.items);
          setNextCursor(result.nextCursor);
        }
      })
      .catch((cause: unknown) => {
        if (active && activeRequest.current === controller)
          setError(
            cause instanceof Error
              ? cause.message
              : "No se pudieron cargar los productos.",
          );
      })
      .finally(() => {
        if (active && activeRequest.current === controller) setLoading(false);
      });
    return () => {
      active = false;
      if (activeRequest.current === controller) activeRequest.current = null;
      controller.abort();
    };
  }, []);

  function applyFilter() {
    setAppliedQuantity(draftQuantity);
    setCursors([]);
    void load(undefined, draftQuantity);
  }

  function clearFilter() {
    setDraftQuantity("");
    setAppliedQuantity("");
    setCursors([]);
    void load(undefined, "");
  }

  function nextPage() {
    if (!nextCursor) return;
    const cursor = nextCursor;
    void load(cursor, appliedQuantity).then((loaded) => {
      if (loaded) setCursors((current) => [...current, cursor]);
    });
  }

  function previousPage() {
    if (!cursors.length) return;
    const previous = cursors.at(-2);
    void load(previous, appliedQuantity).then((loaded) => {
      if (loaded) setCursors((current) => current.slice(0, -1));
    });
  }

  async function save(productId: string | undefined, values: ProductFields) {
    const body = productBody(values);
    if (productId && !values.image) delete (body as Partial<typeof body>).image;
    setSaving(true);
    setError("");
    try {
      await api<Product>(productId ? `/products/${productId}` : "/products", {
        method: productId ? "PATCH" : "POST",
        body: JSON.stringify(body),
      });
      setCursors([]);
      await load(undefined, appliedQuantity);
    } finally {
      setSaving(false);
    }
  }

  async function remove(productId: string) {
    setError("");
    await api<void>(`/products/${productId}`, { method: "DELETE" });
    await load(cursors.at(-1), appliedQuantity);
  }

  return {
    products,
    loading,
    saving,
    error,
    setError,
    draftQuantity,
    setDraftQuantity,
    appliedQuantity,
    nextCursor,
    pageNumber: cursors.length + 1,
    applyFilter,
    clearFilter,
    nextPage,
    previousPage,
    save,
    remove,
  };
}
