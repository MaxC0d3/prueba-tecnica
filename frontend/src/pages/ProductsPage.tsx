import { useState } from "react";
import { Button } from "../components/atoms/Button";
import { Notice } from "../components/atoms/Notice";
import { Skeleton } from "../components/atoms/Skeleton";
import { PageHeading } from "../components/molecules/PageHeading";
import { ProductCard } from "../components/molecules/ProductCard";
import { ProductEditor } from "../components/organisms/ProductEditor";
import type { StaffRole } from "../auth/session";
import { useProducts } from "../features/products/useProducts";
import type { Product, ProductFields } from "../features/products/types";

export function ProductsPage({ role }: Readonly<{ role: StaffRole }>) {
  const catalog = useProducts();
  const [editor, setEditor] = useState<Product | null | undefined>(undefined);
  const [message, setMessage] = useState("");
  const [deleting, setDeleting] = useState<string | null>(null);

  async function save(values: ProductFields) {
    await catalog.save(editor?.id, values);
    setEditor(undefined);
    setMessage(editor ? "Producto actualizado." : "Producto creado.");
  }

  async function remove(product: Product) {
    if (
      role !== "admin" ||
      !window.confirm(
        `¿Eliminar “${product.name}”? Esta acción no se puede deshacer.`,
      )
    )
      return;
    setMessage("");
    setDeleting(product.id);
    try {
      await catalog.remove(product.id);
      setMessage("Producto eliminado.");
    } catch (cause) {
      catalog.setError(
        cause instanceof Error
          ? cause.message
          : "No se pudo eliminar el producto.",
      );
    } finally {
      setDeleting(null);
    }
  }

  return (
    <section id="products" className="content" aria-labelledby="products-title">
      <PageHeading
        id="products-title"
        eyebrow="INVENTARIO"
        title="Productos"
        description="Consulta y actualiza el catálogo."
        action={
          <Button
            variant="primary"
            onClick={() => {
              setMessage("");
              setEditor(null);
            }}
          >
            ＋ Nuevo producto
          </Button>
        }
      />
      <section className="panel filter-panel" aria-label="Filtros de productos">
        <label>
          Cantidad exacta
          <input
            type="number"
            min="0"
            value={catalog.draftQuantity}
            onChange={(event) => catalog.setDraftQuantity(event.target.value)}
            placeholder="Todas"
          />
        </label>
        <Button
          variant="secondary"
          disabled={catalog.loading}
          onClick={() => {
            setMessage("");
            catalog.applyFilter();
          }}
        >
          Aplicar filtro
        </Button>
        {(catalog.draftQuantity || catalog.appliedQuantity) && (
          <Button
            variant="quiet"
            disabled={catalog.loading}
            onClick={() => {
              setMessage("");
              catalog.clearFilter();
            }}
          >
            Limpiar
          </Button>
        )}
      </section>
      {catalog.error && <Notice>{catalog.error}</Notice>}
      {message && <Notice kind="success">{message}</Notice>}
      {editor !== undefined && (
        <ProductEditor
          product={editor}
          saving={catalog.saving}
          onClose={() => setEditor(undefined)}
          onSave={save}
        />
      )}
      <section className="product-list" aria-label="Listado de productos">
        {catalog.loading && (
          <div
            role="status"
            aria-label="Cargando productos"
            className="product-list"
          >
            {Array.from({ length: 3 }, (_, index) => (
              <div className="product-card" key={index}>
                <div className="product-art">
                  <Skeleton width="100%" height="100%" />
                </div>
                <div className="product-info">
                  <Skeleton width="55%" height={18} />
                  <p className="description">
                    <Skeleton width="80%" height={14} />
                  </p>
                  <Skeleton width="35%" height={16} />
                </div>
                <div className="card-actions">
                  <Skeleton width={140} height={34} />
                </div>
              </div>
            ))}
          </div>
        )}
        {!catalog.loading &&
          catalog.products.length === 0 &&
          !catalog.error && (
            <div className="panel empty">
              <span className="empty-icon">□</span>
              <h2>Sin productos</h2>
              <p className="muted">
                No encontramos productos para este filtro.
              </p>
            </div>
          )}
        {!catalog.loading &&
          catalog.products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              role={role}
              deleting={deleting === product.id}
              onEdit={() => {
                setMessage("");
                setEditor(product);
              }}
              onDelete={() => void remove(product)}
            />
          ))}
      </section>
      <div className="pagination">
        <output>
          {catalog.loading
            ? "Cargando productos…"
            : `${catalog.products.length} productos en la página ${catalog.pageNumber}`}
        </output>
        <div>
          <Button
            disabled={catalog.loading || catalog.pageNumber === 1}
            onClick={catalog.previousPage}
          >
            Anterior
          </Button>
          <Button
            disabled={catalog.loading || !catalog.nextCursor}
            onClick={catalog.nextPage}
          >
            Siguiente
          </Button>
        </div>
      </div>
    </section>
  );
}
