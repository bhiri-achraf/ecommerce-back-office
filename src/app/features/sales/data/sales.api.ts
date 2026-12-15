import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Page, PageQuery, toParams } from '../../../shared/table/table.models';

export type CouponKind = 'PERCENT' | 'FIXED_AMOUNT';

export interface CouponRequest {
  code: string;
  kind: CouponKind;
  value: number; // PERCENT: 1000 = 10% (hundredths of a percent); FIXED_AMOUNT: millimes
  minSubtotal: number | null; // millimes
  startsAt: string | null; // ISO instant
  endsAt: string | null;
  maxUses: number | null;
  maxUsesPerUser: number | null;
  active: boolean;
}

/** worked out by the backend from active + the dates */
export type CouponState = 'LIVE' | 'SCHEDULED' | 'EXPIRED' | 'OFF';

export interface Coupon extends CouponRequest {
  id: number;
  state: CouponState;
}

export interface CouponFilters {
  state: CouponState | null;
}

export interface CouponStats {
  total: number;
  live: number;
  scheduled: number;
  ended: number; // expired or turned off
}

export interface Review {
  id: number;
  productId: number;
  productLabel: string;
  username: string;
  rating: number;
  title: string | null;
  body: string | null;
  verifiedPurchase: boolean;
  approved: boolean;
  createdAt: string;
}

export interface ReviewFilters {
  approved: boolean;
  rating: number | null;
}

export interface ReviewStats {
  pending: number;
  approved: number;
  averageRating: number | null;
  verified: number;
}

export interface ShippingMethodRequest {
  label: string;
  price: number; // millimes
  freeAbove: number | null; // millimes
  active: boolean;
}

export interface ShippingMethod extends ShippingMethodRequest {
  id: number;
}

@Injectable({ providedIn: 'root' })
export class SalesApi {
  private readonly http = inject(HttpClient);

  coupons(query: PageQuery & CouponFilters): Observable<Page<Coupon>> {
    return this.http.get<Page<Coupon>>('/api/admin/coupons', { params: toParams(query) });
  }

  couponStats(): Observable<CouponStats> {
    return this.http.get<CouponStats>('/api/admin/coupons/stats');
  }

  /** the backend keeps used coupons: "delete" only turns them off */
  deactivateCoupon(id: number): Observable<void> {
    return this.http.delete<void>(`/api/admin/coupons/${id}`);
  }

  shippingMethods(): Observable<ShippingMethod[]> {
    return this.http.get<ShippingMethod[]>('/api/admin/shipping-methods');
  }

  deleteShippingMethod(id: number): Observable<void> {
    return this.http.delete<void>(`/api/admin/shipping-methods/${id}`);
  }

  reviews(query: PageQuery & ReviewFilters): Observable<Page<Review>> {
    return this.http.get<Page<Review>>('/api/admin/reviews', { params: toParams(query) });
  }

  reviewStats(): Observable<ReviewStats> {
    return this.http.get<ReviewStats>('/api/admin/reviews/stats');
  }

  approveReview(id: number): Observable<Review> {
    return this.http.put<Review>(`/api/admin/reviews/${id}/approve`, null);
  }

  deleteReview(id: number): Observable<void> {
    return this.http.delete<void>(`/api/admin/reviews/${id}`);
  }

  createCoupon(body: CouponRequest): Observable<Coupon> {
    return this.http.post<Coupon>('/api/admin/coupons', body);
  }

  coupon(id: number): Observable<Coupon> {
    return this.http.get<Coupon>(`/api/admin/coupons/${id}`);
  }

  updateCoupon(id: number, body: CouponRequest): Observable<Coupon> {
    return this.http.put<Coupon>(`/api/admin/coupons/${id}`, body);
  }

  createShippingMethod(body: ShippingMethodRequest): Observable<ShippingMethod> {
    return this.http.post<ShippingMethod>('/api/admin/shipping-methods', body);
  }

  shippingMethod(id: number): Observable<ShippingMethod> {
    return this.http.get<ShippingMethod>(`/api/admin/shipping-methods/${id}`);
  }

  updateShippingMethod(id: number, body: ShippingMethodRequest): Observable<ShippingMethod> {
    return this.http.put<ShippingMethod>(`/api/admin/shipping-methods/${id}`, body);
  }
}
