/**
 * The public site header's navigation, left to right. Adding an entry is one
 * line here; its label is an i18n key (`public/locales/en/site.json`, under
 * `nav`).
 */
export interface SiteNavigationItem {
  /** Where the entry links to. */
  path: string;
  /** i18n key of the label, e.g. `site:nav.practices`. */
  label: string;
  /**
   * Active on this exact path only. Left out, the entry is also active on
   * every path under it (`/practices/some-clinic`).
   */
  end?: boolean;
}

const siteNavigationConfig: SiteNavigationItem[] = [
  { path: '/', label: 'site:nav.overview', end: true },
  { path: '/practices', label: 'site:nav.practices' },
  { path: '/lists', label: 'site:nav.lists' },
  { path: '/dsos', label: 'site:nav.dsos' },
  { path: '/market', label: 'site:nav.market' },
];

export default siteNavigationConfig;
