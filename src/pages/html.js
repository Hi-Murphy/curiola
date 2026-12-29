const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escape a value for use in HTML text or a double-quoted attribute. */
export const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ENTITIES[c]);

/** Breadcrumb links (items: { label, href?, icon? }); the last item is the current page and is not a link. */
export function crumbTrail(items) {
  return items
    .map((item, i) => {
      const icon = item.icon ? `<span aria-hidden="true">${esc(item.icon)}</span> ` : '';
      return i === items.length - 1
        ? `<span aria-current="page">${icon}${esc(item.label)}</span>`
        : `<a href="${esc(item.href)}">${icon}${esc(item.label)}</a>`;
    })
    .join('<span class="sep" aria-hidden="true">›</span>');
}
