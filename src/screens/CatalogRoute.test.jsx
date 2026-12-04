import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const products = { pages: [{ products: [] }] };
const rentals = { data: undefined };
vi.mock('@sepetakhq/storefront-kit/hooks/queries', () => ({
  useCategories: () => ({ data: [], isError: false }),
  useProducts: () => ({ data: products, isPending: false, isError: false, hasNextPage: false }),
  useRentals: () => rentals,
}));
const config = { brand: { nav: [], sections: {} } };
vi.mock('@sepetakhq/storefront-kit/config/ConfigProvider', () => ({ useConfig: () => config }));
vi.mock('@sepetakhq/storefront-kit/cart/CartProvider', () => ({ useCart: () => ({ items: [] }) }));
vi.mock('@sepetakhq/storefront-kit/ui/ToastProvider', () => ({ useToast: () => vi.fn() }));

const CatalogRoute = (await import('./CatalogRoute.jsx')).default;

beforeEach(() => {
  config.brand = { nav: [], sections: {} };
  rentals.data = undefined;
});
afterEach(cleanup);

const open = (url) =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <CatalogRoute />
    </MemoryRouter>,
  );

const CAMERA = { name: 'Kamera', book_url: 'https://pesan.test/toko/sewa?p=kamera' };
const rentalLink = (c) => c.querySelector('a[href="/#disewakan"]');

describe('CatalogRoute, a shop with things to rent', () => {
  it("points the bare empty catalogue at the rentals, in the shop's words", () => {
    rentals.data = { book_url: 'https://pesan.test/toko/sewa', items: [CAMERA] };
    config.brand.sections = { rentals_title: 'Sewa kamera' };
    open('/katalog');
    expect(screen.getByRole('link', { name: 'Sewa kamera' }).getAttribute('href')).toBe('/#disewakan');
    // The only action: "see all" would point back at this same empty page.
    expect(screen.getByRole('link', { name: 'Sewa kamera' }).parentElement.children).toHaveLength(1);
    // No empty-catalogue sentence: for a rent-only shop the button says it all.
    expect(screen.queryByText('Katalognya sedang disiapkan. Coba lagi sebentar lagi.')).toBeNull();
  });

  it('adds nothing when there is nothing to rent', () => {
    rentals.data = { book_url: '', items: [] };
    const { container } = open('/katalog');
    expect(rentalLink(container)).toBeNull();
    expect(screen.getByText('Katalognya sedang disiapkan. Coba lagi sebentar lagi.')).toBeTruthy();
  });

  it('leaves an empty category as it was', () => {
    rentals.data = { book_url: 'https://pesan.test/toko/sewa', items: [CAMERA] };
    const { container } = open('/katalog?cat=gaun');
    expect(screen.getByRole('button', { name: 'Lihat semua produk' })).toBeTruthy();
    expect(rentalLink(container)).toBeNull();
  });

  it("is a dark button in its own colour, with the template's default label", () => {
    rentals.data = { book_url: 'https://pesan.test/toko/sewa', items: [CAMERA] };
    const { container } = open('/katalog');
    const link = rentalLink(container);
    expect(link.textContent).toBe('Disewakan');
    expect(link.className).toBe('hv-dark');
    expect(link.style.color).not.toBe('');
  });
});
