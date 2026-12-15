import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Page, PageQuery, toParams } from '../../../shared/table/table.models';
import {
  Attribute,
  AttributeRequest,
  AttributeValue,
  AttributeValueRequest,
  Category,
  CategoryRequest,
  MediaRequest,
  Product,
  ProductFilters,
  ProductMedia,
  ProductListItem,
  ProductStats,
  ProductRequest,
  Sku,
  SkuRequest,
  StockMovementRequest,
  Tag,
  TagRequest,
  Unit,
  UnitRequest,
} from './catalog.models';

// One place for the catalog URLs (/api/admin/...)
@Injectable({ providedIn: 'root' })
export class CatalogApi {
  private readonly http = inject(HttpClient);

  categories(): Observable<Category[]> {
    return this.http.get<Category[]>('/api/admin/categories');
  }

  createCategory(body: CategoryRequest): Observable<Category> {
    return this.http.post<Category>('/api/admin/categories', body);
  }

  category(id: number): Observable<Category> {
    return this.http.get<Category>(`/api/admin/categories/${id}`);
  }

  updateCategory(id: number, body: CategoryRequest): Observable<Category> {
    return this.http.put<Category>(`/api/admin/categories/${id}`, body);
  }

  deleteCategory(id: number): Observable<void> {
    return this.http.delete<void>(`/api/admin/categories/${id}`);
  }

  units(): Observable<Unit[]> {
    return this.http.get<Unit[]>('/api/admin/units');
  }

  createUnit(body: UnitRequest): Observable<Unit> {
    return this.http.post<Unit>('/api/admin/units', body);
  }

  unit(id: number): Observable<Unit> {
    return this.http.get<Unit>(`/api/admin/units/${id}`);
  }

  updateUnit(id: number, body: UnitRequest): Observable<Unit> {
    return this.http.put<Unit>(`/api/admin/units/${id}`, body);
  }

  deleteUnit(id: number): Observable<void> {
    return this.http.delete<void>(`/api/admin/units/${id}`);
  }

  tags(): Observable<Tag[]> {
    return this.http.get<Tag[]>('/api/tags');
  }

  createTag(body: TagRequest): Observable<Tag> {
    return this.http.post<Tag>('/api/admin/tags', body);
  }

  tag(id: number): Observable<Tag> {
    return this.http.get<Tag>(`/api/admin/tags/${id}`);
  }

  updateTag(id: number, body: TagRequest): Observable<Tag> {
    return this.http.put<Tag>(`/api/admin/tags/${id}`, body);
  }

  deleteTag(id: number): Observable<void> {
    return this.http.delete<void>(`/api/admin/tags/${id}`);
  }

  attributes(): Observable<Attribute[]> {
    return this.http.get<Attribute[]>('/api/admin/attributes');
  }

  createAttribute(body: AttributeRequest): Observable<Attribute> {
    return this.http.post<Attribute>('/api/admin/attributes', body);
  }

  attribute(id: number): Observable<Attribute> {
    return this.http.get<Attribute>(`/api/admin/attributes/${id}`);
  }

  updateAttribute(id: number, body: AttributeRequest): Observable<Attribute> {
    return this.http.put<Attribute>(`/api/admin/attributes/${id}`, body);
  }

  deleteAttribute(id: number): Observable<void> {
    return this.http.delete<void>(`/api/admin/attributes/${id}`);
  }

  attributeValues(attributeId: number): Observable<AttributeValue[]> {
    return this.http.get<AttributeValue[]>(`/api/admin/attributes/${attributeId}/values`);
  }

  createAttributeValue(
    attributeId: number,
    body: AttributeValueRequest,
  ): Observable<AttributeValue> {
    return this.http.post<AttributeValue>(`/api/admin/attributes/${attributeId}/values`, body);
  }

  updateAttributeValue(
    attributeId: number,
    id: number,
    body: AttributeValueRequest,
  ): Observable<AttributeValue> {
    return this.http.put<AttributeValue>(`/api/admin/attributes/${attributeId}/values/${id}`, body);
  }

  deleteAttributeValue(attributeId: number, id: number): Observable<void> {
    return this.http.delete<void>(`/api/admin/attributes/${attributeId}/values/${id}`);
  }

  /** one page of the admin table */
  products(query: PageQuery & ProductFilters): Observable<Page<ProductListItem>> {
    return this.http.get<Page<ProductListItem>>('/api/admin/products', {
      params: toParams(query),
    });
  }

  productStats(): Observable<ProductStats> {
    return this.http.get<ProductStats>('/api/admin/products/stats');
  }

  /** the backend never deletes a product: it sets it to ARCHIVED */
  archiveProduct(id: number): Observable<void> {
    return this.http.delete<void>(`/api/admin/products/${id}`);
  }

  createProduct(body: ProductRequest): Observable<Product> {
    return this.http.post<Product>('/api/admin/products', body);
  }

  product(id: number): Observable<Product> {
    return this.http.get<Product>(`/api/admin/products/${id}`);
  }

  updateProduct(id: number, body: ProductRequest): Observable<Product> {
    return this.http.put<Product>(`/api/admin/products/${id}`, body);
  }

  /** every SKU of the product, the turned-off ones too */
  skus(productId: number): Observable<Sku[]> {
    return this.http.get<Sku[]>(`/api/admin/products/${productId}/skus`);
  }

  updateSku(productId: number, id: number, body: SkuRequest): Observable<Sku> {
    return this.http.put<Sku>(`/api/admin/products/${productId}/skus/${id}`, body);
  }

  /** a SKU may be in an order, so the backend turns it off instead of deleting it */
  deactivateSku(productId: number, id: number): Observable<void> {
    return this.http.delete<void>(`/api/admin/products/${productId}/skus/${id}`);
  }

  /** the product's files (100 is the most the backend sends in one page) */
  productMedia(productId: number): Observable<Page<ProductMedia>> {
    return this.http.get<Page<ProductMedia>>('/api/admin/media', {
      params: toParams({ productId, size: 100, sort: 'position,asc' }),
    });
  }

  updateMedia(id: number, body: MediaRequest): Observable<unknown> {
    return this.http.put(`/api/admin/media/${id}`, body);
  }

  deleteMedia(id: number): Observable<void> {
    return this.http.delete<void>(`/api/admin/media/${id}`);
  }

  createSku(productId: number, body: SkuRequest): Observable<Sku> {
    return this.http.post<Sku>(`/api/admin/products/${productId}/skus`, body);
  }

  addStock(skuId: number, body: StockMovementRequest): Observable<unknown> {
    return this.http.post(`/api/admin/skus/${skuId}/stock`, body);
  }

  createMedia(body: MediaRequest): Observable<unknown> {
    return this.http.post('/api/admin/media', body);
  }
}

/** Categories in tree order, with their depth, for a <select>: "Men", "— Shoes", "— — Running" */
export function categoryOptions(categories: Category[]): { id: number; label: string }[] {
  const children = new Map<number | null, Category[]>();
  for (const c of categories) {
    const list = children.get(c.parentId) ?? [];
    list.push(c);
    children.set(c.parentId, list);
  }
  const result: { id: number; label: string }[] = [];
  const walk = (parentId: number | null, depth: number) => {
    const list = (children.get(parentId) ?? []).sort((a, b) => a.position - b.position);
    for (const c of list) {
      result.push({ id: c.id, label: '— '.repeat(depth) + c.label });
      walk(c.id, depth + 1);
    }
  };
  walk(null, 0);
  return result;
}
