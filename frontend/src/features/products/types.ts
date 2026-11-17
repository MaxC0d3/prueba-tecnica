export type Product = {
  id: string;
  name: string;
  description: string;
  price: number;
  quantity: number;
  sku: number;
  image: string | null;
};

export type ProductFields = {
  name: string;
  description: string;
  price: string;
  quantity: string;
  sku: string;
  image?: string;
};

export function emptyProduct(): ProductFields {
  return { name: "", description: "", price: "", quantity: "", sku: "" };
}

export function productFields(product: Product): ProductFields {
  return {
    name: product.name,
    description: product.description,
    price: String(product.price),
    quantity: String(product.quantity),
    sku: String(product.sku),
  };
}

export function validateProduct(values: ProductFields) {
  const errors: string[] = [];
  const price = Number(values.price);
  const quantity = Number(values.quantity);
  const sku = Number(values.sku);
  if (!values.name.trim() || values.name.trim().length > 250)
    errors.push("El nombre es obligatorio y debe tener máximo 250 caracteres.");
  if (!Number.isFinite(price) || price < 0)
    errors.push("El precio debe ser un número mayor o igual a cero.");
  if (!Number.isInteger(quantity) || quantity < 0 || quantity > 2147483647)
    errors.push("La cantidad debe ser un entero positivo válido.");
  if (!Number.isInteger(sku) || sku < -2147483648 || sku > 2147483647)
    errors.push("El SKU debe ser un entero válido.");
  return errors;
}

export function productBody(values: ProductFields) {
  return {
    name: values.name.trim(),
    description: values.description,
    price: Number(values.price),
    quantity: Number(values.quantity),
    sku: Number(values.sku),
    image: values.image ?? null,
  };
}

export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        reject(new Error("No se pudo leer la imagen."));
        return;
      }
      resolve(reader.result.split(",")[1] || "");
    };
    reader.onerror = () => reject(new Error("No se pudo leer la imagen."));
    reader.readAsDataURL(file);
  });
}
