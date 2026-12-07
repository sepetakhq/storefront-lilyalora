import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';

import { Img, SIZES } from '../ui/Img.jsx';
import { useConfig } from '@sepetakhq/storefront-kit/config/ConfigProvider';
import { useRentals } from '@sepetakhq/storefront-kit/hooks/queries';
import { rentalLine } from '@sepetakhq/storefront-kit/shared/format';
import { sectionText } from '../lib/copy.js';

/** The home anchor the menu link jumps to. */
export const RENTALS_ID = 'disewakan';

/**
 * What the shop rents out. Not product cards: nothing here goes in the cart.
 * Each button opens the booking page, /sewa on this site.
 * No items (bookings off, nothing to rent, an older API) means no
 * section at all.
 */
export function RentalsSection() {
  const { brand } = useConfig();
  const { data } = useRentals();
  const ref = useRef(null);
  const items = data?.items ?? [];
  const hasItems = items.length > 0;
  // The cards are a few of them; the booking page lists the rest.
  const more = typeof data?.total === 'number' && data.total > items.length;

  // A cold load of /#disewakan arrives before this section exists, so the
  // browser's own jump finds nothing. Router navigations are ScrollRestoration's.
  useEffect(() => {
    if (hasItems && window.location.hash === `#${RENTALS_ID}`) ref.current?.scrollIntoView?.();
  }, [hasItems]);

  if (!hasItems) return null;

  const button = sectionText(brand.sections, 'rental_button');

  return (
    <section
      id={RENTALS_ID}
      ref={ref}
      style={{ maxWidth: 1200, margin: '0 auto', padding: '48px 20px', scrollMarginTop: 80 }}
    >
      {/* The home's section head: the title left, "see all" right. */}
      <div
        style={{
          display: 'flex',
          alignItems: 'baseline',
          justifyContent: 'space-between',
          gap: 16,
          flexWrap: 'wrap',
          marginBottom: 20,
        }}
      >
        <h2
          style={{
            fontFamily: "'Cormorant Garamond',serif",
            fontSize: 34,
            fontWeight: 600,
            margin: 0,
          }}
        >
          {sectionText(brand.sections, 'rentals_title')}
        </h2>
        {more && (
          <BookLink href={data.book_url} className="hv-pink" style={{ fontWeight: 700, color: '#B4557A', fontSize: 14.5 }}>
            {sectionText(brand.sections, 'rentals_see_all')}
          </BookLink>
        )}
      </div>
      <div className="product-grid">
        {items.map((item) => (
          <article
            key={item.book_url}
            style={{
              background: '#fff',
              border: '1px solid #F0E4CF',
              borderRadius: 18,
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <Img
              src={item.image}
              srcSet={item.image_srcset}
              sizes={SIZES.card}
              alt={item.name}
              ratio="4/5"
              width={item.image_width}
              height={item.image_height}
            />
            <div style={{ padding: '14px 16px 16px', display: 'flex', flexDirection: 'column', flex: 1 }}>
              <div style={{ fontWeight: 700, fontSize: 15.5 }}>{item.name}</div>
              {rentalLine(item) ? (
                <div style={{ fontSize: 14, color: '#8A7D70', margin: '4px 0 0' }}>{rentalLine(item)}</div>
              ) : null}
              {/* Pinned to the card's foot so a row's buttons line up. */}
              <div style={{ marginTop: 'auto', paddingTop: 14 }}>
                <BookLink
                  className="hv-primary"
                  href={item.book_url}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    textAlign: 'center',
                    minHeight: 44,
                    background: '#D26E8E',
                    color: '#fff',
                    borderRadius: 999,
                    padding: '10px 14px',
                    fontWeight: 700,
                    fontSize: 14,
                  }}
                >
                  {button}
                </BookLink>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

/** The menu's way to the section, labelled like it; only while it has items. */
export function useRentalsLink() {
  const { brand } = useConfig();
  const { data } = useRentals();
  if (!data?.items?.length) return null;
  return { to: '/sewa', label: sectionText(brand.sections, 'rentals_title') };
}

/** The server sends `/sewa?p=…`; an absolute address (an older API) leaves the site. */
export function BookLink({ href, ...rest }) {
  return href?.startsWith('/') ? <Link to={href} {...rest} /> : <a href={href} {...rest} />;
}
