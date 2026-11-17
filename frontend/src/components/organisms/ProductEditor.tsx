import { useEffect, useRef, useState, type SubmitEvent } from "react";
import { Button } from "../atoms/Button";
import {
  fileToBase64,
  productFields,
  type Product,
  type ProductFields,
  validateProduct,
} from "../../features/products/types";

export function ProductEditor({
  product,
  saving,
  onClose,
  onSave,
}: Readonly<{
  product: Product | null;
  saving: boolean;
  onClose: () => void;
  onSave: (values: ProductFields) => Promise<void>;
}>) {
  const [values, setValues] = useState<ProductFields>(() =>
    product
      ? productFields(product)
      : { name: "", description: "", price: "", quantity: "", sku: "" },
  );
  const [error, setError] = useState("");
  const dialogRef = useRef<HTMLDialogElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    const opener =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    dialog?.showModal();
    nameRef.current?.focus();
    return () => {
      dialog?.close();
      if (opener?.isConnected) opener.focus();
    };
  }, []);

  function close() {
    dialogRef.current?.close();
    onClose();
  }

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const errors = validateProduct(values);
    if (errors.length) {
      setError(errors.join(" "));
      return;
    }
    setError("");
    try {
      await onSave(values);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "No se pudo guardar el producto.",
      );
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="panel editor"
      aria-labelledby="editor-title"
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
    >
      <div className="panel-heading">
        <h2 id="editor-title">
          {product ? "Editar producto" : "Nuevo producto"}
        </h2>
        <Button
          variant="quiet"
          className="icon-button"
          aria-label="Cerrar formulario"
          onClick={close}
        >
          ×
        </Button>
      </div>
      <form onSubmit={submit}>
        <div className="form-grid">
          <label>
            <span>Nombre</span>
            <input
              ref={nameRef}
              required
              maxLength={250}
              value={values.name}
              onChange={(event) =>
                setValues({ ...values, name: event.target.value })
              }
            />
          </label>
          <label>
            <span>SKU</span>
            <input
              required
              type="number"
              step="1"
              value={values.sku}
              onChange={(event) =>
                setValues({ ...values, sku: event.target.value })
              }
            />
          </label>
          <label>
            <span>Precio</span>
            <input
              required
              type="number"
              min="0"
              step="any"
              value={values.price}
              onChange={(event) =>
                setValues({ ...values, price: event.target.value })
              }
            />
          </label>
          <label>
            <span>Cantidad</span>
            <input
              required
              type="number"
              min="0"
              step="1"
              value={values.quantity}
              onChange={(event) =>
                setValues({ ...values, quantity: event.target.value })
              }
            />
          </label>
          <label className="span-2">
            <span>Descripción</span>
            <textarea
              rows={3}
              value={values.description}
              onChange={(event) =>
                setValues({ ...values, description: event.target.value })
              }
            />
          </label>
          <label className="span-2">
            <span>Imagen</span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/gif,image/webp,image/avif"
              aria-describedby={
                product?.image && !values.image ? "image-hint" : undefined
              }
              onChange={async (event) => {
                const file = event.target.files?.[0];
                if (!file) return;
                if (
                  ![
                    "image/png",
                    "image/jpeg",
                    "image/gif",
                    "image/webp",
                    "image/avif",
                  ].includes(file.type)
                ) {
                  setError(
                    "Selecciona una imagen PNG, JPEG, GIF, WebP o AVIF.",
                  );
                  return;
                }
                if (file.size > 300 * 1024 * 1024) {
                  setError("La imagen no puede superar 300 MB.");
                  return;
                }
                try {
                  const image = await fileToBase64(file);
                  setValues((current) => ({ ...current, image }));
                  setError("");
                } catch (cause) {
                  setError(
                    cause instanceof Error
                      ? cause.message
                      : "No se pudo leer la imagen.",
                  );
                }
              }}
            />
            {product?.image && !values.image && (
              <span id="image-hint" className="field-hint">
                Se conservará la imagen actual si no seleccionas otra.
              </span>
            )}
          </label>
        </div>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <div className="form-actions">
          <Button onClick={close}>Cancelar</Button>
          <Button type="submit" variant="primary" pending={saving}>
            Guardar producto
          </Button>
        </div>
      </form>
    </dialog>
  );
}
