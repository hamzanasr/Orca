// Customer ratings and comments for the "التقييمات / Reviews" section on every boat page.
// build.mjs reads this file; after editing it run `node boats-src/build.mjs`.
//
//   slug: { rating: 5, items: [ { name: 'أبو فهد', date: '2026-12', text: 'رحلة ممتازة…', rating: 5 } ] }
//
// - rating: the boat's overall score out of 5. A boat that is not listed shows "no ratings yet".
// - items: customer comments, newest first. `text` is shown as written (any language) on both the
//   Arabic and English page; `date` (YYYY-MM) and `rating` (stars for that comment) are optional.
// No review count is shown and no rating goes into the JSON-LD until real comments are added.

const top = () => ({ rating: 5, items: [] });

// The boats under "الأكثر طلباً" on the home page start at 5 / 5.
export const REVIEWS = {
  barbaros: top(),
  'orca-7': top(),
  'fares-777': top(),
  mori: top(),
  nardo: top(),
  tam: top(),
  Beneteau: top(),
  'baby-orax-40': top(),
  'baby-ambassador': top(),
  atlas: top(),
  lazurdi: top(),
  shaheen: top(),
};
