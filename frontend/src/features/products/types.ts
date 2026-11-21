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

function detectImageMime(image: string) {
  const header = atob(image.slice(0, 24));
  const bytes = Uint8Array.from(header, (character) => character.charCodeAt(0));
  const matches = (...signature: number[]) =>
    signature.every((byte, index) => bytes[index] === byte);

  if (matches(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a))
    return "image/png";
  if (matches(0xff, 0xd8, 0xff)) return "image/jpeg";
  if (header.startsWith("GIF87a") || header.startsWith("GIF89a"))
    return "image/gif";
  if (header.startsWith("RIFF") && header.slice(8, 12) === "WEBP")
    return "image/webp";
  if (
    header.slice(4, 8) === "ftyp" &&
    ["avif", "avis"].includes(header.slice(8, 12))
  ) {
    return "image/avif";
  }
  return "image/png";
}

export function productImageDataUrl(image: string) {
  try {
    return `data:${detectImageMime(image)};base64,${image}`;
  } catch {
    return `data:image/png;base64,${image}`;
  }
}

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
