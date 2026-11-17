import { useState } from 'react'
import { Button } from '../components/atoms/Button'
import { Notice } from '../components/atoms/Notice'
import { PageHeading } from '../components/molecules/PageHeading'
import { ProductCard } from '../components/molecules/ProductCard'
import { ProductEditor } from '../components/organisms/ProductEditor'
import type { StaffRole } from '../auth/session'
import { useProducts } from '../features/products/useProducts'
import type { Product, ProductFields } from '../features/products/types'

export function ProductsPage({ role }: Readonly<{ role: StaffRole }>) {
  const catalog = useProducts()
  const [editor, setEditor] = useState<Product | null | undefined>(undefined)
  const [message, setMessage] = useState('')

  async function save(values: ProductFields) {
    await catalog.save(editor?.id, values)
    setEditor(undefined)
    setMessage(editor ? 'Producto actualizado.' : 'Producto creado.')
  }

  async function remove(product: Product) {
    if (role !== 'admin' || !window.confirm(`¿Eliminar “${product.name}”? Esta acción no se puede deshacer.`)) return
    setMessage('')
    try { await catalog.remove(product.id); setMessage('Producto eliminado.') }
    catch (cause) { catalog.setError(cause instanceof Error ? cause.message : 'No se pudo eliminar el producto.') }
  }

  return <section id="products" className="content" aria-labelledby="products-title">
    <PageHeading id="products-title" eyebrow="INVENTARIO" title="Productos" description="Consulta y actualiza el catálogo."
      action={<Button variant="primary" onClick={() => { setMessage(''); setEditor(null) }}>＋ Nuevo producto</Button>} />
    <section className="panel filter-panel" aria-label="Filtros de productos">
      <label>Cantidad exacta<input type="number" min="0" value={catalog.draftQuantity} onChange={(event) => catalog.setDraftQuantity(event.target.value)} placeholder="Todas" /></label>
      <Button variant="secondary" onClick={() => { setMessage(''); catalog.applyFilter() }}>Aplicar filtro</Button>
      {(catalog.draftQuantity || catalog.appliedQuantity) && <Button variant="quiet" onClick={() => { setMessage(''); catalog.clearFilter() }}>Limpiar</Button>}
    </section>
    {catalog.error && <Notice>{catalog.error}</Notice>}{message && <Notice kind="success">{message}</Notice>}
    {editor !== undefined && <ProductEditor product={editor} saving={catalog.saving} onClose={() => setEditor(undefined)} onSave={save} />}
    <section className="product-list" aria-label="Listado de productos">
      {catalog.loading && <div className="panel empty"><p className="muted">Cargando productos…</p></div>}
      {!catalog.loading && catalog.products.length === 0 && !catalog.error && <div className="panel empty"><span className="empty-icon">□</span><h2>Sin productos</h2><p className="muted">No encontramos productos para este filtro.</p></div>}
      {!catalog.loading && catalog.products.map((product) => <ProductCard key={product.id} product={product} role={role} onEdit={() => { setMessage(''); setEditor(product) }} onDelete={() => void remove(product)} />)}
    </section>
    <div className="pagination"><output>{catalog.loading ? 'Cargando productos…' : `${catalog.products.length} productos en la página ${catalog.pageNumber}`}</output><div><Button disabled={catalog.pageNumber === 1} onClick={catalog.previousPage}>Anterior</Button><Button disabled={!catalog.nextCursor} onClick={catalog.nextPage}>Siguiente</Button></div></div>
  </section>
}
