const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escape a value for use in HTML text or a double-quoted attribute. */
export const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ENTITIES[c]);

/** Breadcrumb links; the last item is the current page and is not a link. */
export function crumbTrail(items) {
  return items
    .map((item, i) =>
      i === items.length - 1
        ? `<span aria-current="page">${esc(item.label)}</span>`
        : `<a href="${esc(item.href)}">${esc(item.label)}</a>`,
    )
    .join('<span class="sep" aria-hidden="true">›</span>');
}
