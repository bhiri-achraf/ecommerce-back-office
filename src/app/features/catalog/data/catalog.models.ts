// Same shapes as the backend records (com.shop.ecommerce.*Request / *Response)

export type ProductStatus = 'DRAFT' | 'ACTIVE' | 'ARCHIVED';
export type AttributeKind = 'DROPDOWN' | 'COLOR' | 'TEXT' | 'INTERVAL';
export type SkuAvailability =
  'IN_STOCK' | 'OUT_OF_STOCK' | 'IN_ARRIVAL' | 'MADE_TO_ORDER' | 'PRE_ORDER';

export interface Category {
  id: number;
  parentId: number | null;
  label: string;
  slug: string;
  position: number;
  visible: boolean;
}

export interface CategoryRequest {
  parentId: number | null;
  label: string;
  slug: string;
  position: number | null;
  visible: boolean;
}

export interface Unit {
  id: number;
  code: string;
  label: string;
  minimalQuantity: number | null;
}

export interface UnitRequest {
  label: string;
  code: string;
  minimalQuantity: number | null;
}

export interface Tag {
  id: number;
  label: string;
  slug: string;
}

export interface TagRequest {
  label: string;
  slug: string;
}

export interface Attribute {
  id: number;
  name: string;
  kind: AttributeKind;
  position: number;
  visible: boolean;
}

export interface AttributeRequest {
  name: string;
  kind: AttributeKind;
  position: number | null;
  visible: boolean;
}

export interface AttributeValue {
  id: number;
  attributeId: number;
  label: string;
  colorCode: string | null;
  position: number;
}

export interface AttributeValueRequest {
  label: string;
  colorCode: string | null;
  position: number | null;
}

export interface Product {
  id: number;
  categoryId: number;
  label: string;
  slug: string;
  summary: string | null;
  description: string | null;
  brand: string | null;
  status: ProductStatus;
  unitId: number | null;
  saleUnitId: number | null;
  minOrderQty: number;
  tags: Tag[];
}

/** stock of a product = its active SKUs added together; 0 = out, 1–5 = low */
export type StockLevel = 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK';

/** one row of the admin products table */
export interface ProductListItem {
  id: number;
  label: string;
  slug: string;
  brand: string | null;
  status: ProductStatus;
  categoryId: number;
  categoryLabel: string;
  coverUrl: string | null;
  skuCount: number;
  skuCode: string | null; // the first one
  stock: number;
  stockLevel: StockLevel;
  minPriceTtc: number | null; // millimes
  maxPriceTtc: number | null;
  tags: Tag[];
}

export interface ProductFilters {
  status: ProductStatus | null;
  categoryId: number | null;
  stock: StockLevel | null;
}

export interface ProductStats {
  total: number;
  active: number;
  draft: number;
  archived: number;
  activeOutOfStock: number;
}

export interface ProductRequest {
  categoryId: number;
  label: string;
  slug: string;
  summary: string | null;
  description: string | null;
  brand: string | null;
  status: ProductStatus;
  unitId: number | null;
  saleUnitId: number | null;
  minOrderQty: number | null;
  tagIds: number[];
}

export interface Sku {
  id: number;
  productId: number;
  code: string;
  barcode: string | null;
  priceHt: number;
  tvaRate: number;
  discountRate: number | null;
  priceTtc: number;
  stockQuantity: number;
  availability: SkuAvailability;
  allowOrder: boolean;
  active: boolean;
  values: AttributeValue[];
}

export interface SkuRequest {
  code: string;
  barcode: string | null;
  priceHt: number; // millimes
  tvaRate: number;
  discountRate: number | null;
  availability: SkuAvailability;
  allowOrder: boolean;
  active: boolean;
  valueIds: number[];
}

export interface StockMovementRequest {
  quantity: number;
  reason: 'RESTOCK' | 'RETURN' | 'ADJUSTMENT';
  note: string | null;
}

export interface ProductMedia {
  id: number;
  kind: 'IMAGE' | 'PDF';
  url: string;
  alt: string | null;
  position: number;
}

export interface MediaRequest {
  kind: 'IMAGE' | 'PDF';
  url: string;
  alt: string | null;
  position: number;
  productId: number;
}
