import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Page, PageQuery, toParams } from '../../../shared/table/table.models';

export interface SliderRequest {
  title: string | null;
  description: string | null;
  imageUrl: string;
  linkUrl: string | null;
  position: number | null;
  visible: boolean;
}

export interface Slider extends SliderRequest {
  id: number;
}

export interface Media {
  id: number;
  kind: 'IMAGE' | 'PDF';
  url: string;
  alt: string | null;
  position: number;
  productId: number | null;
  attributeValueId: number | null;
  categoryId: number | null;
  /** the name of the product, category or value it belongs to */
  ownerLabel: string | null;
}

export interface MediaFilters {
  kind: Media['kind'] | null;
}

export interface MediaStats {
  total: number;
  images: number;
  pdfs: number;
  productImages: number;
}

@Injectable({ providedIn: 'root' })
export class ContentApi {
  private readonly http = inject(HttpClient);

  createSlider(body: SliderRequest): Observable<Slider> {
    return this.http.post<Slider>('/api/admin/sliders', body);
  }

  slider(id: number): Observable<Slider> {
    return this.http.get<Slider>(`/api/admin/sliders/${id}`);
  }

  updateSlider(id: number, body: SliderRequest): Observable<Slider> {
    return this.http.put<Slider>(`/api/admin/sliders/${id}`, body);
  }

  sliders(): Observable<Slider[]> {
    return this.http.get<Slider[]>('/api/admin/sliders');
  }

  deleteSlider(id: number): Observable<void> {
    return this.http.delete<void>(`/api/admin/sliders/${id}`);
  }

  media(query: PageQuery & MediaFilters): Observable<Page<Media>> {
    return this.http.get<Page<Media>>('/api/admin/media', { params: toParams(query) });
  }

  mediaStats(): Observable<MediaStats> {
    return this.http.get<MediaStats>('/api/admin/media/stats');
  }

  deleteMedia(id: number): Observable<void> {
    return this.http.delete<void>(`/api/admin/media/${id}`);
  }
}
