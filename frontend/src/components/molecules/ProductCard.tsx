import {
  productImageDataUrl,
  type Product,
} from "../../features/products/types";
import type { StaffRole } from "../../auth/session";
import { Button } from "../atoms/Button";

export function ProductCard({
  product,
  role,
  onEdit,
  onDelete,
  deleting,
}: Readonly<{
  product: Product;
  role: StaffRole;
  onEdit: () => void;
  onDelete: () => void;
  deleting: boolean;
}>) {
  return (
    <article className="product-card">
      <div className="product-art" aria-hidden="true">
        {product.image ? (
          <img
            src={productImageDataUrl(product.image)}
            alt=""
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        ) : (
          <span>✳</span>
        )}
      </div>
      <div className="product-info">
        <div className="product-title">
          <h2>{product.name}</h2>
          <span className="sku">SKU {product.sku}</span>
        </div>
        <p className="description">
          {product.description || "Sin descripción"}
        </p>
        <div className="product-meta">
          <strong>${Number(product.price).toFixed(2)}</strong>
          <span>{product.quantity} unidades</span>
        </div>
      </div>
      <div className="card-actions">
        <Button aria-label={`Editar ${product.name}`} onClick={onEdit}>
          Editar
        </Button>
        {role === "admin" && (
          <Button
            variant="danger"
            aria-label={`Eliminar ${product.name}`}
            onClick={onDelete}
            pending={deleting}
          >
            Eliminar
          </Button>
        )}
      </div>
    </article>
  );
}
