import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Icon from '../components/Icon';
import ProductCard from '../components/ProductCard';
import {
  Breadcrumbs,
  Button,
  EmptyState,
  Input,
  ProductCardSkeleton,
  cx,
} from '../components/ui';
import { api } from '../api/client';
import usePageTitle from '../hooks/usePageTitle';

const SORTS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'price_low', label: 'Price: low to high' },
  { value: 'price_high', label: 'Price: high to low' },
  { value: 'name', label: 'Name: A to Z' },
];

const RX_FILTERS = [
  { value: '', label: 'All products' },
  { value: 'otc', label: 'Over the counter' },
  { value: 'required', label: 'Prescription only' },
];

const PAGE_SIZE = 24;

export default function Catalog({ mode }) {
  const [searchParams, setSearchParams] = useSearchParams();

  const query = searchParams.get('q') ?? '';
  const category = searchParams.get('category') ?? '';
  const sort = searchParams.get('sort') ?? (mode === 'offers' ? 'price_low' : 'newest');
  const rx = searchParams.get('rx') ?? '';
  const minPrice = searchParams.get('min_price') ?? '';
  const maxPrice = searchParams.get('max_price') ?? '';
  const inStock = searchParams.get('in_stock') === '1';

  const [products, setProducts] = useState(null);
  const [meta, setMeta] = useState({ count: 0, has_next: false, page: 1 });
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const [categories, setCategories] = useState([]);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [priceDraft, setPriceDraft] = useState({ min: minPrice, max: maxPrice });

  const activeCategory = categories.find((c) => c.slug === category);

  usePageTitle(
    query
      ? `Search: ${query}`
      : activeCategory
        ? activeCategory.name
        : mode === 'offers'
          ? 'Offers'
          : 'All medicines',
  );

  useEffect(() => {
    api.categories().then(setCategories).catch(() => setCategories([]));
  }, []);

  useEffect(() => {
    setPriceDraft({ min: minPrice, max: maxPrice });
  }, [minPrice, maxPrice]);

  const filters = useMemo(
    () => ({
      q: query,
      category,
      sort,
      rx,
      min_price: minPrice,
      max_price: maxPrice,
      in_stock: inStock ? '1' : '',
      page_size: PAGE_SIZE,
    }),
    [query, category, sort, rx, minPrice, maxPrice, inStock],
  );

  // Reload from page 1 whenever any filter changes.
  useEffect(() => {
    const controller = new AbortController();
    setProducts(null);
    setError(null);

    api
      .products({ ...filters, page: 1 }, controller.signal)
      .then((data) => {
        setProducts(data.results);
        setMeta({ count: data.count, has_next: data.has_next, page: data.page });
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setError(err.message);
      });

    return () => controller.abort();
  }, [filters]);

  const loadMore = useCallback(async () => {
    setLoadingMore(true);
    try {
      const data = await api.products({ ...filters, page: meta.page + 1 });
      setProducts((current) => [...(current ?? []), ...data.results]);
      setMeta({ count: data.count, has_next: data.has_next, page: data.page });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingMore(false);
    }
  }, [filters, meta.page]);

  const patchParams = useCallback(
    (patch) => {
      const next = new URLSearchParams(searchParams);
      for (const [key, value] of Object.entries(patch)) {
        if (value === '' || value === null || value === undefined) next.delete(key);
        else next.set(key, value);
      }
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams],
  );

  const activeChips = [
    activeCategory && { key: 'category', label: activeCategory.name },
    query && { key: 'q', label: `“${query}”` },
    rx && { key: 'rx', label: RX_FILTERS.find((f) => f.value === rx)?.label },
    (minPrice || maxPrice) && {
      key: 'price',
      label: `₹${minPrice || 0} – ₹${maxPrice || '∞'}`,
    },
    inStock && { key: 'in_stock', label: 'In stock only' },
  ].filter(Boolean);

  const clearChip = (key) => {
    if (key === 'price') patchParams({ min_price: '', max_price: '' });
    else patchParams({ [key]: '' });
  };

  const clearAll = () =>
    setSearchParams(mode === 'offers' ? { sort: 'price_low' } : {}, { replace: true });

  return (
    <div className="container page">
      <Breadcrumbs
        trail={[
          { label: 'Home', to: '/' },
          { label: mode === 'offers' ? 'Offers' : 'Medicines', to: '/medicines' },
          ...(activeCategory ? [{ label: activeCategory.name }] : []),
          ...(query ? [{ label: `Search: ${query}` }] : []),
        ]}
      />

      <div className="catalog">
        <aside className={cx('filters', filtersOpen && 'is-open')} aria-label="Product filters">
          <div className="filters__head">
            <span className="row" style={{ gap: 'var(--sp-2)' }}>
              <Icon name="filter" size={16} /> Filters
            </span>
            {activeChips.length > 0 && (
              <button type="button" className="link text-sm" onClick={clearAll}>
                Clear all
              </button>
            )}
          </div>

          <div className="filter-group">
            <div className="filter-group__title">Category</div>
            <div className="filter-group__list">
              <button
                type="button"
                className={cx('filter-link', !category && 'is-active')}
                onClick={() => patchParams({ category: '' })}
              >
                All categories
              </button>
              {categories.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={cx('filter-link', category === item.slug && 'is-active')}
                  onClick={() => patchParams({ category: item.slug })}
                >
                  <span>{item.name}</span>
                  <span className="filter-link__count">{item.product_count}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="filter-group">
            <div className="filter-group__title">Prescription</div>
            <div className="filter-group__list">
              {RX_FILTERS.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  className={cx('filter-link', rx === item.value && 'is-active')}
                  onClick={() => patchParams({ rx: item.value })}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="filter-group">
            <div className="filter-group__title">Price range</div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                patchParams({ min_price: priceDraft.min, max_price: priceDraft.max });
              }}
            >
              <div className="price-inputs">
                <Input
                  type="number"
                  min="0"
                  placeholder="Min"
                  aria-label="Minimum price"
                  value={priceDraft.min}
                  onChange={(e) => setPriceDraft((d) => ({ ...d, min: e.target.value }))}
                />
                <span className="text-subtle">—</span>
                <Input
                  type="number"
                  min="0"
                  placeholder="Max"
                  aria-label="Maximum price"
                  value={priceDraft.max}
                  onChange={(e) => setPriceDraft((d) => ({ ...d, max: e.target.value }))}
                />
              </div>
              <Button
                type="submit"
                variant="outline"
                size="sm"
                block
                className="mt-3"
                style={{ marginTop: 'var(--sp-3)' }}
              >
                Apply price
              </Button>
            </form>
          </div>

          <div className="filter-group">
            <div className="filter-group__title">Availability</div>
            <label className="check">
              <input
                type="checkbox"
                checked={inStock}
                onChange={(e) => patchParams({ in_stock: e.target.checked ? '1' : '' })}
              />
              <span className="check__label">In stock only</span>
            </label>
          </div>
        </aside>

        <div>
          <div className="catalog__toolbar">
            <div className="catalog__count">
              {products === null ? (
                'Loading products…'
              ) : (
                <>
                  <strong>{meta.count}</strong> product{meta.count === 1 ? '' : 's'}
                  {query && <> matching “{query}”</>}
                </>
              )}
            </div>

            <div className="row" style={{ gap: 'var(--sp-3)' }}>
              <Button
                variant="outline"
                size="sm"
                icon="filter"
                className="filter-toggle"
                onClick={() => setFiltersOpen((open) => !open)}
              >
                {filtersOpen ? 'Hide filters' : 'Filters'}
              </Button>

              <div className="catalog__sort">
                <label htmlFor="sort" className="text-sm text-muted">
                  Sort
                </label>
                <select
                  id="sort"
                  className="select"
                  value={sort}
                  onChange={(e) => patchParams({ sort: e.target.value })}
                >
                  {SORTS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {activeChips.length > 0 && (
            <div className="active-filters">
              {activeChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  className="chip"
                  onClick={() => clearChip(chip.key)}
                >
                  {chip.label}
                  <Icon name="close" size={13} />
                </button>
              ))}
            </div>
          )}

          {error ? (
            <div className="alert alert--danger">
              <span className="alert__icon">
                <Icon name="alert" size={17} />
              </span>
              <div>
                <div className="alert__title">Could not load the catalogue</div>
                {error}
              </div>
            </div>
          ) : products === null ? (
            <div className="product-grid">
              {Array.from({ length: 8 }).map((_, i) => (
                <ProductCardSkeleton key={i} />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="card">
              <EmptyState
                icon="search"
                title="No products matched those filters"
                actions={
                  <>
                    <Button variant="secondary" onClick={clearAll}>
                      Clear all filters
                    </Button>
                    <Button as="link" to="/upload-prescription" variant="outline" icon="upload">
                      Upload a prescription
                    </Button>
                  </>
                }
              >
                Try a broader search term, widen the price range, or browse a different
                category.
              </EmptyState>
            </div>
          ) : (
            <>
              <div className="product-grid">
                {products.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              {meta.has_next && (
                <div className="text-center" style={{ marginTop: 'var(--sp-8)' }}>
                  <Button
                    variant="secondary"
                    size="lg"
                    onClick={loadMore}
                    loading={loadingMore}
                    iconAfter="chevronDown"
                  >
                    Load more products
                  </Button>
                  <p className="text-sm text-subtle" style={{ marginTop: 'var(--sp-3)' }}>
                    Showing {products.length} of {meta.count}
                  </p>
                </div>
              )}

              {!meta.has_next && products.length > PAGE_SIZE && (
                <p
                  className="text-center text-sm text-subtle"
                  style={{ marginTop: 'var(--sp-8)' }}
                >
                  You have reached the end — {meta.count} products in total.
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
