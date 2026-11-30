// US#05-SP4: builds the query string for GET /api/jobs and for the page URL (/jobs?...).
// Only filters that have a value are sent, and the page is only added after page 1.
export function buildSearchParams(filters, page = 1) {
  const params = new URLSearchParams();
  Object.entries(filters || {}).forEach(([key, value]) => {
    const text = String(value ?? "").trim();
    if (text !== "") {
      params.set(key, text);
    }
  });
  if (Number.isInteger(page) && page > 1) {
    params.set("page", String(page));
  }
  return params;
}
