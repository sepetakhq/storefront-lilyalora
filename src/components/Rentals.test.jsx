import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

afterEach(cleanup);

const config = { brand: { sections: {}, nav: [] } };
vi.mock('@sepetakhq/storefront-kit/config/ConfigProvider', () => ({
  useConfig: () => config,
}));

const rentals = { data: { book_url: '', items: [] } };
vi.mock('@sepetakhq/storefront-kit/hooks/queries', () => ({
  useRentals: () => rentals,
}));

vi.mock('@sepetakhq/storefront-kit/cart/CartProvider', () => ({
  useCart: () => ({ count: 0 }),
}));

const { RentalsSection } = await import('./Rentals.jsx');
const Header = (await import('./Header.jsx')).default;

const KAMERA = {
  name: 'Kamera Mirrorless',
  image: 'https://cdn.test/kamera_800.webp',
  image_srcset: 'https://cdn.test/kamera_400.webp 400w, https://cdn.test/kamera_800.webp 800w',
  image_width: 800,
  image_height: 1000,
  from_price: 350000,
  from_label: '12 jam',
  book_url: '/sewa?p=kamera',
};

function setup({ items = [], sections = {}, isMobile = false, menuOpen = false, at = '/', data = {} } = {}) {
  config.brand = { sections, nav: [{ path: '/', label: 'Beranda' }, { path: '/katalog', label: 'Katalog' }] };
  rentals.data = { book_url: '/sewa', items, ...data };
  return render(
    <MemoryRouter initialEntries={[at]}>
      <Header isMobile={isMobile} menuOpen={menuOpen} onToggleMenu={() => {}} onNavigate={() => {}} />
      <RentalsSection />
    </MemoryRouter>,
  );
}

describe('Disewakan', () => {
  // Bookings off, nothing to rent and an API from before the route all reach
  // the template as an empty list: no section, no menu link.
  it('draws no section and no menu link without items', () => {
    const { container } = setup();

    expect(container.querySelector('#disewakan')).toBeNull();
    expect(screen.queryByText('Disewakan')).toBeNull();
  });

  it('draws a card per item with the price line and a booking link', () => {
    const { container } = setup({ items: [KAMERA, { ...KAMERA, name: 'PS5', book_url: '/sewa?p=ps5' }] });

    const section = container.querySelector('#disewakan');
    expect(section.querySelector('h2').textContent).toBe('Disewakan');
    expect(section.querySelectorAll('article').length).toBe(2);
    expect(screen.getAllByText('Sewa mulai Rp 350.000 / 12 jam').length).toBe(2);

    const img = screen.getByAltText('Kamera Mirrorless');
    expect(img.getAttribute('srcset')).toBe(KAMERA.image_srcset);
    expect(img.getAttribute('width')).toBe('800');
    expect(img.getAttribute('height')).toBe('1000');
    expect(img.getAttribute('loading')).toBe('lazy');

    const buttons = screen.getAllByRole('link', { name: 'Pilih tanggal sewa' });
    expect(buttons.map((a) => a.getAttribute('href'))).toEqual([
      '/sewa?p=kamera',
      '/sewa?p=ps5',
    ]);
  });

  it('drops the price line for an item without a price', () => {
    setup({ items: [{ ...KAMERA, from_price: null }] });

    expect(screen.queryByText(/Sewa mulai/)).toBeNull();
    expect(screen.getByRole('link', { name: 'Pilih tanggal sewa' })).toBeTruthy();
  });

  it("uses the merchant's words for the heading, the button and the menu link", () => {
    const { container } = setup({
      items: [KAMERA],
      sections: { rentals_title: ' Sewa Alat ', rental_button: 'Cek tanggal' },
    });

    expect(container.querySelector('#disewakan h2').textContent).toBe('Sewa Alat');
    expect(screen.getByRole('link', { name: 'Cek tanggal' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Sewa Alat' }).getAttribute('href')).toBe('/sewa');
  });

  it('links the desktop menu to the booking page', () => {
    setup({ items: [KAMERA] });

    expect(screen.getByRole('link', { name: 'Disewakan' }).getAttribute('href')).toBe('/sewa');
  });

  // The heading can be 80 characters; in the desktop bar it stays one line.
  it('keeps a long heading to one cut-short line in the desktop menu', () => {
    const long = 'Koleksi Busana Pesta dan Kebaya yang Bisa Anda Sewa untuk Acara Spesial';
    const { container } = setup({ items: [KAMERA], sections: { rentals_title: long } });

    const link = container.querySelector('header nav a[href="/sewa"]');
    expect(link.textContent).toBe(long);
    expect(link.getAttribute('title')).toBe(long);
    expect(link.style.whiteSpace).toBe('nowrap');
    expect(link.style.textOverflow).toBe('ellipsis');
    expect(link.style.maxWidth).toBe('180px');
  });

  it('links the phone menu to the booking page', () => {
    setup({ items: [KAMERA], isMobile: true, menuOpen: true });

    expect(screen.getByRole('link', { name: 'Disewakan' }).getAttribute('href')).toBe('/sewa');
  });

  it('marks itself as the current page on /sewa, on desktop and in the phone menu', () => {
    setup({ items: [KAMERA], at: '/sewa' });
    let link = screen.getByRole('link', { name: 'Disewakan' });
    expect(link.getAttribute('aria-current')).toBe('page');
    expect(link.style.color).toBe('rgb(210, 110, 142)');
    cleanup();
    setup({ items: [KAMERA], isMobile: true, menuOpen: true, at: '/sewa' });
    link = screen.getByRole('link', { name: 'Disewakan' });
    expect(link.getAttribute('aria-current')).toBe('page');
    expect(link.style.color).toBe('rgb(210, 110, 142)');
  });

  // An API from before /sewa sent the order app's address: leave the site.
  it('opens an absolute booking address as a plain link', () => {
    setup({ items: [{ ...KAMERA, book_url: 'https://order.test/toko/sewa?p=kamera' }] });
    expect(screen.getByRole('link', { name: 'Pilih tanggal sewa' }).getAttribute('href')).toBe('https://order.test/toko/sewa?p=kamera');
  });

  // The API sends a few cards and how many there are in all; the booking
  // page lists the rest.
  it('links the booking page in the head when the shop rents more than the cards', () => {
    const { container } = setup({ items: [KAMERA, { ...KAMERA, name: 'PS5', book_url: '/sewa?p=ps5' }], sections: { rentals_see_all: 'Semua sewaan' }, data: { total: 111 } });
    const link = [...container.querySelectorAll('#disewakan a')].find((a) => a.textContent.includes('Semua sewaan'));
    expect(link?.getAttribute('href')).toBe('/sewa');
  });

  it('has no see-all without a total (an older API) or when every item has a card', () => {
    for (const data of [{ book_url: '/sewa' }, { book_url: '/sewa', total: 2 }]) {
      const { container } = setup({ items: [KAMERA, { ...KAMERA, name: 'PS5', book_url: '/sewa?p=ps5' }], sections: { rentals_see_all: 'Semua sewaan' }, data });
      expect(container.querySelector('#disewakan').textContent).not.toContain('Semua sewaan');
      expect(container.querySelector('#disewakan a[href="/sewa"]')).toBeNull();
      cleanup();
    }
  });
});
