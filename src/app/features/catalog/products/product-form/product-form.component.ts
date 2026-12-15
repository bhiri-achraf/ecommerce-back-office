import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import {
  FormControl,
  FormGroup,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import {
  catchError,
  concat,
  forkJoin,
  map,
  Observable,
  of,
  switchMap,
  tap,
  throwError,
  toArray,
} from 'rxjs';
import { EditLoadingComponent } from '../../../../shared/components/edit-loading.component';
import { FormSectionComponent } from '../../../../shared/components/form-section.component';
import { PageHeaderComponent } from '../../../../shared/components/page-header.component';
import { IconComponent } from '../../../../shared/icon/icon.component';
import { FormState } from '../../../../shared/utils/form-state';
import { EditState } from '../../../../shared/utils/edit-state';
import { formatTnd, toMillimes } from '../../../../shared/utils/money';
import { SLUG_PATTERN, slugify } from '../../../../shared/utils/slugify';
import { CatalogApi, categoryOptions } from '../../data/catalog.api';
import {
  AttributeValue,
  Product,
  ProductMedia,
  ProductRequest,
  ProductStatus,
  Sku,
  SkuAvailability,
  SkuRequest,
} from '../../data/catalog.models';

const MAX_IMAGES = 8;
const URL_PATTERN = /^https?:\/\/\S+$/;

/** everything the edit page needs, read in one go */
interface ProductData {
  product: Product;
  skus: Sku[];
  images: ProductMedia[];
  /** all the values of each attribute the SKUs use, by attribute id */
  optionValues: Map<number, AttributeValue[]>;
}

/** a SKU is found again by its values: "3-8" (Black + M), "" for a product without variants */
function keyOf(valueIds: number[]): string {
  return [...valueIds].sort((a, b) => a - b).join('-');
}

/** one "option" of the Variants section: an attribute and the values the product comes in */
interface VariantOption {
  attributeId: number | null;
  values: AttributeValue[]; // all the values of the attribute
  selected: number[]; // the ones this product uses
}

type VariantRow = FormGroup<{
  key: FormControl<string>; // the sorted value ids, to keep a row when the options change
  name: FormControl<string>;
  valueIds: FormControl<number[]>;
  code: FormControl<string>;
  price: FormControl<number | null>;
  stock: FormControl<number>;
}>;

@Component({
  selector: 'app-product-form',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    NgTemplateOutlet,
    PageHeaderComponent,
    FormSectionComponent,
    IconComponent,
    EditLoadingComponent,
  ],
  templateUrl: './product-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductFormComponent {
  private readonly api = inject(CatalogApi);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly statuses: { value: ProductStatus; label: string }[] = [
    { value: 'DRAFT', label: 'Draft' },
    { value: 'ACTIVE', label: 'Active' },
    { value: 'ARCHIVED', label: 'Archived' },
  ];
  protected readonly availabilities: { value: SkuAvailability; label: string }[] = [
    { value: 'IN_STOCK', label: 'In stock' },
    { value: 'OUT_OF_STOCK', label: 'Out of stock' },
    { value: 'IN_ARRIVAL', label: 'Arriving soon' },
    { value: 'MADE_TO_ORDER', label: 'Made to order' },
    { value: 'PRE_ORDER', label: 'Pre-order' },
  ];
  protected readonly tvaRates = [19, 13, 7, 0];

  protected readonly form = this.fb.group({
    // product
    label: ['', [Validators.required, Validators.maxLength(255)]],
    slug: ['', [Validators.required, Validators.maxLength(255), Validators.pattern(SLUG_PATTERN)]],
    summary: ['', Validators.maxLength(255)],
    description: [''],
    status: ['DRAFT' as ProductStatus],
    categoryId: [null as number | null, Validators.required],
    brand: ['', Validators.maxLength(255)],
    unitId: [null as number | null],
    saleUnitId: [null as number | null],
    minOrderQty: [1, Validators.min(1)],
    // pricing: the same for every variant (price = default for a new variant)
    price: [null as number | null, [Validators.required, Validators.min(0)]],
    discountRate: [null as number | null, [Validators.min(0), Validators.max(100)]],
    tvaRate: [19],
    // inventory of a product without variants
    code: ['', [Validators.required, Validators.maxLength(255)]],
    barcode: ['', Validators.maxLength(255)],
    stock: [0, Validators.min(0)],
    availability: ['IN_STOCK' as SkuAvailability],
    allowOrder: [false],
    active: [true],
    variants: this.fb.array<VariantRow>([]),
  });
  protected readonly state = new FormState(this.form);

  // lists for the selects
  protected readonly categories = toSignal(this.api.categories().pipe(map(categoryOptions)), {
    initialValue: [],
  });
  protected readonly units = toSignal(this.api.units(), { initialValue: [] });
  protected readonly tags = toSignal(this.api.tags(), { initialValue: [] });
  protected readonly attributes = toSignal(this.api.attributes(), { initialValue: [] });

  protected readonly selectedTagIds = signal<number[]>([]);
  protected readonly selectedTags = computed(() =>
    this.tags().filter((tag) => this.selectedTagIds().includes(tag.id)),
  );
  protected readonly otherTags = computed(() =>
    this.tags().filter((tag) => !this.selectedTagIds().includes(tag.id)),
  );

  protected readonly images = signal<string[]>([]);
  protected readonly imageError = signal<string | null>(null);
  protected readonly maxImages = MAX_IMAGES;

  protected readonly options = signal<VariantOption[]>([]);
  private readonly removedKeys = new Set<string>();

  /**
   * The product was created but a SKU or an image was refused.
   * Saving again goes on with this product and sends only what is missing.
   */
  protected readonly partial = signal<Product | null>(null);
  private readonly doneSteps = new Set<string>(); // "sku:KEY", "off:KEY", "media:URL", "drop:ID"

  /** from the route "products/:id/edit"; none on "products/new" */
  readonly id = input<string>();
  protected readonly edit = new EditState(
    this.id,
    (id) => this.load(id),
    (data) => this.fill(data),
  );
  /** what the backend has now (edit only): the SKUs by key, the turned-off ones too */
  private savedSkus = new Map<string, Sku>();
  private savedImages: ProductMedia[] = [];

  constructor() {
    this.form.controls.label.valueChanges.pipe(takeUntilDestroyed()).subscribe((label) => {
      // when editing, the slug stays: changing it breaks the links already shared
      if (!this.form.controls.slug.dirty && !this.edit.isEdit()) {
        this.form.controls.slug.setValue(slugify(label));
      }
    });
  }

  protected get variants() {
    return this.form.controls.variants;
  }

  protected statusLabel(): string {
    return this.statuses.find((s) => s.value === this.form.controls.status.value)?.label ?? '';
  }

  // ---------- pricing ----------

  /** what the customer pays, the same formula as SkuResponse.priceTtc in the backend */
  protected priceTtc(priceTnd: number | null): number | null {
    const ht = toMillimes(priceTnd);
    if (ht === null) {
      return null;
    }
    const { discountRate, tvaRate } = this.form.getRawValue();
    return Math.round((ht * (100 - (discountRate ?? 0)) * (100 + tvaRate)) / 10_000);
  }

  protected priceHt(): number | null {
    return toMillimes(this.form.controls.price.value);
  }

  protected money(millimes: number | null): string {
    return millimes === null ? '—' : formatTnd(millimes);
  }

  // ---------- tags ----------

  protected addTag(id: string): void {
    if (id) {
      this.selectedTagIds.update((ids) => [...ids, Number(id)]);
    }
  }

  protected removeTag(id: number): void {
    this.selectedTagIds.update((ids) => ids.filter((x) => x !== id));
  }

  // ---------- media ----------

  protected addImage(input: HTMLInputElement): void {
    const url = input.value.trim();
    if (!url) {
      return;
    }
    if (!URL_PATTERN.test(url)) {
      this.imageError.set('Enter an address that starts with https://');
      return;
    }
    if (this.images().includes(url)) {
      this.imageError.set('This image is already in the list.');
      return;
    }
    this.images.update((list) => [...list, url].slice(0, MAX_IMAGES));
    input.value = '';
    this.imageError.set(null);
  }

  protected removeImage(index: number): void {
    this.images.update((list) => list.filter((_, i) => i !== index));
  }

  protected makeCover(index: number): void {
    this.images.update((list) => [list[index], ...list.filter((_, i) => i !== index)]);
  }

  // ---------- variants ----------

  protected attributeName(id: number | null): string {
    return this.attributes().find((a) => a.id === id)?.name ?? '';
  }

  protected canAddOption(): boolean {
    return this.options().length < this.attributes().length;
  }

  /** the attributes not used by another option */
  protected freeAttributes(current: number | null) {
    const used = this.options().map((o) => o.attributeId);
    return this.attributes().filter((a) => a.id === current || !used.includes(a.id));
  }

  protected addOption(): void {
    this.options.update((list) => [...list, { attributeId: null, values: [], selected: [] }]);
  }

  protected removeOption(index: number): void {
    this.options.update((list) => list.filter((_, i) => i !== index));
    this.syncVariants();
  }

  protected chooseAttribute(index: number, value: string): void {
    const attributeId = value ? Number(value) : null;
    this.patchOption(index, { attributeId, values: [], selected: [] });
    this.syncVariants();
    if (attributeId !== null) {
      this.api.attributeValues(attributeId).subscribe((values) => {
        // all values are selected at first: remove the ones the product doesn't come in
        this.patchOption(index, { values, selected: values.map((v) => v.id) });
        this.syncVariants();
      });
    }
  }

  protected toggleValue(index: number, valueId: number): void {
    const option = this.options()[index];
    const adding = !option.selected.includes(valueId);
    const selected = adding
      ? [...option.selected, valueId]
      : option.selected.filter((id) => id !== valueId);
    if (adding) {
      // ticking a value again brings back the rows removed with it
      for (const key of [...this.removedKeys]) {
        if (key.split('-').includes(String(valueId))) {
          this.removedKeys.delete(key);
        }
      }
    }
    this.patchOption(index, { selected });
    this.syncVariants();
  }

  protected removeVariant(index: number): void {
    this.removedKeys.add(this.variants.at(index).controls.key.value);
    this.variants.removeAt(index);
    this.updateInventoryRules();
  }

  private patchOption(index: number, patch: Partial<VariantOption>): void {
    this.options.update((list) => list.map((o, i) => (i === index ? { ...o, ...patch } : o)));
  }

  /** every combination of the selected values (Black/S, Black/M, Blue/S…) */
  private combinations(): AttributeValue[][] {
    const groups = this.options()
      .filter((o) => o.selected.length > 0)
      .map((o) => o.values.filter((v) => o.selected.includes(v.id)));

    let combos: AttributeValue[][] = groups.length ? [[]] : [];
    for (const group of groups) {
      combos = combos.flatMap((combo) => group.map((value) => [...combo, value]));
    }
    return combos;
  }

  private combinationKeys(): string[] {
    return this.combinations().map((combo) => keyOf(combo.map((v) => v.id)));
  }

  /** one row per combination; a row the user changed or removed is kept as it is */
  private syncVariants(): void {
    const combos = this.combinations();

    const existing = new Map(this.variants.controls.map((row) => [row.controls.key.value, row]));
    const { code, price } = this.form.getRawValue();
    const base = (code || this.form.controls.slug.value || 'SKU').toUpperCase();

    this.variants.clear();
    for (const combo of combos) {
      const valueIds = combo.map((v) => v.id).sort((a, b) => a - b);
      const key = keyOf(valueIds);
      if (this.removedKeys.has(key)) {
        continue;
      }
      // a SKU the backend already has (a turned-off one, when editing) comes back as it was
      const saved = this.savedSkus.get(key);
      this.variants.push(
        existing.get(key) ??
          this.fb.group({
            key: [key],
            name: [combo.map((v) => v.label).join(' / ')],
            valueIds: [valueIds],
            code: [
              saved?.code ??
                base + '-' + combo.map((v) => slugify(v.label).toUpperCase()).join('-'),
              [Validators.required, Validators.maxLength(255)],
            ],
            price: [saved ? saved.priceHt / 1000 : price, [Validators.required, Validators.min(0)]],
            stock: [saved?.stockQuantity ?? 0, Validators.min(0)],
          }),
      );
    }
    this.updateInventoryRules();
  }

  /** with variants, the SKU code and the price are on each row, not on the product */
  private updateInventoryRules(): void {
    const { code, price } = this.form.controls;
    if (this.variants.length) {
      code.clearValidators();
      price.setValidators(Validators.min(0));
    } else {
      code.setValidators([Validators.required, Validators.maxLength(255)]);
      price.setValidators([Validators.required, Validators.min(0)]);
    }
    code.updateValueAndValidity();
    price.updateValueAndValidity();
  }

  // ---------- save ----------

  protected saveAs(status: ProductStatus): void {
    this.form.controls.status.setValue(status);
    this.save();
  }

  protected save(): void {
    const v = this.form.getRawValue();
    const id = this.edit.id();
    const created = this.partial();
    const body: ProductRequest = {
      categoryId: v.categoryId ?? 0,
      label: v.label,
      slug: v.slug,
      summary: v.summary || null,
      description: v.description || null,
      brand: v.brand || null,
      status: v.status,
      unitId: v.unitId,
      saleUnitId: v.saleUnitId,
      minOrderQty: v.minOrderQty,
      tagIds: this.selectedTagIds(),
    };

    // edit: update it; add: create it (or go on with the one already created)
    const product$ = id
      ? this.api.updateProduct(id, body)
      : created
        ? of(created)
        : this.api.createProduct(body);

    const save$ = product$.pipe(
      switchMap((product) =>
        concat(...this.skuTasks(product.id), ...this.mediaTasks(product.id)).pipe(
          toArray(),
          map(() => product),
          catchError((err) => {
            if (!id) {
              this.partial.set(product);
            }
            return throwError(() => err);
          }),
        ),
      ),
    );

    this.state.submit(
      save$,
      (product) => {
        if (id) {
          return `Product “${product.label}” saved.`;
        }
        const skus = this.variants.length || 1;
        return `Product “${product.label}” saved with ${skus} SKU(s) and ${this.images().length} image(s).`;
      },
      () => {
        if (id) {
          // read it all again: the new SKUs and images get their ids, the stock its new value
          this.doneSteps.clear();
          this.edit.reload();
        } else {
          this.resetAll();
        }
      },
    );
  }

  /**
   * One SKU (no variants) or one per variant row.
   * New: create it, then its starting stock. Already saved: update it, and a changed
   * stock becomes an "adjustment" (the backend keeps a history, stock is never just set).
   * Saved SKUs that are no longer wanted are turned off (they may be in orders).
   */
  private skuTasks(productId: number): Observable<unknown>[] {
    const v = this.form.getRawValue();
    const common = {
      tvaRate: v.tvaRate,
      discountRate: v.discountRate,
      availability: v.availability,
      allowOrder: v.allowOrder,
      active: v.active,
    };
    const rows: { key: string; sku: SkuRequest; stock: number }[] = v.variants.length
      ? v.variants.map((row) => ({
          key: row.key,
          sku: {
            ...common,
            code: row.code,
            barcode: null,
            priceHt: toMillimes(row.price) ?? 0,
            valueIds: row.valueIds,
          },
          stock: row.stock,
        }))
      : [
          {
            key: '',
            sku: {
              ...common,
              code: v.code,
              barcode: v.barcode || null,
              priceHt: toMillimes(v.price) ?? 0,
              valueIds: [],
            },
            stock: v.stock,
          },
        ];

    const saves = rows
      .filter(({ key }) => !this.doneSteps.has('sku:' + key))
      .map(({ key, sku, stock }) => {
        // a turned-off SKU with the same values is turned on again (the backend
        // refuses two SKUs with the same values, even when one is off)
        const saved = this.savedSkus.get(key);
        const task$ = saved
          ? this.api.updateSku(productId, saved.id, sku).pipe(
              switchMap((updated) =>
                stock !== saved.stockQuantity
                  ? this.api.addStock(updated.id, {
                      quantity: stock - saved.stockQuantity,
                      reason: 'ADJUSTMENT',
                      note: 'Changed in the product form',
                    })
                  : of(null),
              ),
            )
          : this.api.createSku(productId, sku).pipe(
              switchMap((created) =>
                stock > 0
                  ? this.api.addStock(created.id, {
                      quantity: stock,
                      reason: 'RESTOCK',
                      note: 'Starting stock',
                    })
                  : of(null),
              ),
            );
        return task$.pipe(tap(() => this.doneSteps.add('sku:' + key)));
      });

    const wanted = new Set(rows.map((row) => row.key));
    const turnOffs = [...this.savedSkus]
      .filter(([key, sku]) => sku.active && !wanted.has(key) && !this.doneSteps.has('off:' + key))
      .map(([key, sku]) =>
        this.api.deactivateSku(productId, sku.id).pipe(tap(() => this.doneSteps.add('off:' + key))),
      );

    return [...saves, ...turnOffs];
  }

  /** removed images are deleted; new ones created; moved ones get their new position */
  private mediaTasks(productId: number): Observable<unknown>[] {
    const urls = this.images();
    const deletes = this.savedImages
      .filter((m) => !urls.includes(m.url) && !this.doneSteps.has('drop:' + m.id))
      .map((m) => this.api.deleteMedia(m.id).pipe(tap(() => this.doneSteps.add('drop:' + m.id))));
    const saves = urls
      .map((url, position) => ({
        url,
        position,
        saved: this.savedImages.find((m) => m.url === url),
      }))
      .filter(({ url, position, saved }) => {
        const unchanged = saved !== undefined && saved.position === position;
        return !unchanged && !this.doneSteps.has('media:' + url);
      })
      .map(({ url, position, saved }) => {
        const body = {
          kind: 'IMAGE' as const,
          url,
          alt: this.form.controls.label.value,
          position,
          productId,
        };
        const task$ = saved ? this.api.updateMedia(saved.id, body) : this.api.createMedia(body);
        return task$.pipe(tap(() => this.doneSteps.add('media:' + url)));
      });
    return [...deletes, ...saves];
  }

  // ---------- edit: load and fill ----------

  private load(id: number): Observable<ProductData> {
    return forkJoin({
      product: this.api.product(id),
      skus: this.api.skus(id),
      images: this.api
        .productMedia(id)
        .pipe(map((page) => page.items.filter((m) => m.kind === 'IMAGE'))),
    }).pipe(
      switchMap((data) => {
        const attributeIds = [
          ...new Set(data.skus.flatMap((sku) => sku.values.map((v) => v.attributeId))),
        ];
        // forkJoin of nothing never answers, so no attributes = an empty map now
        const values$ = attributeIds.length
          ? forkJoin(attributeIds.map((attributeId) => this.api.attributeValues(attributeId)))
          : of([]);
        return values$.pipe(
          map((lists) => ({
            ...data,
            optionValues: new Map(attributeIds.map((attributeId, i) => [attributeId, lists[i]])),
          })),
        );
      }),
    );
  }

  private fill({ product, skus, images, optionValues }: ProductData): void {
    const active = skus.filter((sku) => sku.active);
    // a product whose SKUs are all turned off still shows them (with "Sell" off)
    const shown = active.length ? active : skus;
    const first = shown[0] as Sku | undefined;
    const simple = shown.length === 1 && shown[0].values.length === 0 ? shown[0] : null;
    // the backend sets "in stock" / "out of stock" itself from the quantity;
    // only a choice like "made to order" is worth showing
    const special = shown
      .map((sku) => sku.availability)
      .find((a) => a !== 'IN_STOCK' && a !== 'OUT_OF_STOCK');

    this.savedSkus = new Map(skus.map((sku) => [keyOf(sku.values.map((v) => v.id)), sku]));
    this.savedImages = [...images].sort((a, b) => a.position - b.position);
    this.partial.set(null);
    this.doneSteps.clear();

    this.variants.clear();
    this.form.reset({
      label: product.label,
      slug: product.slug,
      summary: product.summary ?? '',
      description: product.description ?? '',
      status: product.status,
      categoryId: product.categoryId,
      brand: product.brand ?? '',
      unitId: product.unitId,
      saleUnitId: product.saleUnitId,
      minOrderQty: product.minOrderQty,
      price: first ? first.priceHt / 1000 : null,
      discountRate: first?.discountRate ?? null,
      tvaRate: first ? Number(first.tvaRate) : 19,
      code: simple?.code ?? '',
      barcode: simple?.barcode ?? '',
      stock: simple?.stockQuantity ?? 0,
      availability: special ?? 'IN_STOCK',
      allowOrder: first?.allowOrder ?? false,
      active: skus.length === 0 || active.length > 0,
    });
    this.selectedTagIds.set(product.tags.map((tag) => tag.id));
    this.images.set(this.savedImages.map((m) => m.url));

    // the options: each attribute the SKUs use, with the values they use ticked
    const withValues = simple ? [] : shown.filter((sku) => sku.values.length > 0);
    const attributeIds = [
      ...new Set(withValues.flatMap((sku) => sku.values.map((v) => v.attributeId))),
    ];
    const used = new Set(withValues.flatMap((sku) => sku.values.map((v) => v.id)));
    this.options.set(
      attributeIds.map((attributeId) => {
        const values = optionValues.get(attributeId) ?? [];
        return {
          attributeId,
          values,
          selected: values.filter((v) => used.has(v.id)).map((v) => v.id),
        };
      }),
    );

    // one row per SKU; the combinations the product doesn't sell (Blue / XL) stay out
    for (const sku of withValues) {
      const valueIds = sku.values.map((v) => v.id).sort((a, b) => a - b);
      this.variants.push(
        this.fb.group({
          key: [keyOf(valueIds)],
          name: [sku.values.map((v) => v.label).join(' / ')],
          valueIds: [valueIds],
          code: [sku.code, [Validators.required, Validators.maxLength(255)]],
          price: [(sku.priceHt / 1000) as number | null, [Validators.required, Validators.min(0)]],
          stock: [sku.stockQuantity, Validators.min(0)],
        }),
      );
    }
    this.removedKeys.clear();
    const sold = new Set(withValues.map((sku) => keyOf(sku.values.map((v) => v.id))));
    for (const key of this.combinationKeys()) {
      if (!sold.has(key)) {
        this.removedKeys.add(key);
      }
    }
    this.syncVariants(); // puts the rows in option order and sets the inventory rules
  }

  private resetAll(): void {
    this.partial.set(null);
    this.doneSteps.clear();
    this.form.reset();
    this.variants.clear();
    this.options.set([]);
    this.removedKeys.clear();
    this.selectedTagIds.set([]);
    this.images.set([]);
    this.updateInventoryRules();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}
