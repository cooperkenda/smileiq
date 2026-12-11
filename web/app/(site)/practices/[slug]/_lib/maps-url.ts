/**
 * The Google Maps search link for a practice: its coordinates when it has
 * both, otherwise its street address, city and province. Null when there is
 * nothing to search for.
 */
export function practiceMapsUrl(practice: {
  latitude: number | null;
  longitude: number | null;
  address_line1: string | null;
  city: string | null;
  state: string | null;
}): string | null {
  const query =
    practice.latitude != null && practice.longitude != null
      ? `${practice.latitude},${practice.longitude}`
      : [practice.address_line1, practice.city, practice.state]
          .filter(Boolean)
          .join(', ');

  if (!query) return null;

  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}
