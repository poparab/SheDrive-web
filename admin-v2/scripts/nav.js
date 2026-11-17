/**
 * nav.js — SheDrive admin portal navigation manifest (v2 design)
 * The single source of truth for the sidebar. `key` is what a screen passes to
 * <ad-shell active="...">; `icon` is a file name inside vendor/icons/, taken
 * from the delivered design kit's sidebar; `labelKey` is an i18n key from
 * i18n/core.js, so the sidebar reads in whichever language is active. `count`
 * is optional and names a counter in ad-shell's NAV_COUNTS.
 */

export const NAV_SECTIONS = [
  {
    labelKey: 'nav.operations',
    items: [
      { key: 'dashboard', labelKey: 'nav.dashboard', href: 'dashboard.html', icon: 'Dashboard-2.svg' },
      { key: 'trips', labelKey: 'nav.trips', href: 'trips.html', icon: 'trips.svg' },
      // SOS sits above Safety reports: a live emergency outranks women-only triage.
      // `count` names a live counter ad-shell renders beside the label (open cases).
      { key: 'sos', labelKey: 'nav.sos', href: 'sos-requests.html', icon: 'lifeboat.svg', count: 'openSos' },
      { key: 'safety', labelKey: 'nav.safety', href: 'safety-reports.html', icon: 'shield.svg' },
      // Questions and answers shown in the rider and driver apps (rider|driver/help.html).
      { key: 'faq', labelKey: 'nav.faq', href: 'faq.html', icon: 'faq.svg' },
    ],
  },
  {
    labelKey: 'nav.people',
    items: [
      {
        key: 'driver-applications',
        labelKey: 'nav.driverApplications',
        href: 'driver-applications.html',
        icon: 'applications.svg',
      },
      { key: 'drivers', labelKey: 'nav.drivers', href: 'drivers.html', icon: 'steering-wheel.svg' },
      { key: 'riders', labelKey: 'nav.riders', href: 'riders.html', icon: 'user-star.svg' },
    ],
  },
  {
    // Daily finance work, in the order it happens: approve, check balances,
    // pay out, bring settlements in, rider fees. Approvals first — it is the
    // checker's inbox (maker-checker, 2026-10-14 spec §1).
    labelKey: 'nav.finance',
    items: [
      { key: 'approvals', labelKey: 'nav.approvals', href: 'approvals.html', icon: 'checked-2.svg', count: 'pendingApprovals' },
      { key: 'balances', labelKey: 'nav.balances', href: 'balances.html', icon: 'balance.svg' },
      { key: 'payouts', labelKey: 'nav.payouts', href: 'payouts.html', icon: 'wallet-minus.svg' },
      {
        key: 'settlement-imports',
        labelKey: 'nav.settlementImports',
        href: 'settlement-imports.html',
        icon: 'wallet-plus.svg',
      },
      { key: 'rider-balances', labelKey: 'nav.riderBalances', href: 'rider-balances.html', icon: 'wallet.svg' },
    ],
  },
  {
    // Configuration that rarely changes; its changes still go through Approvals.
    labelKey: 'nav.pricing',
    items: [
      { key: 'pricing-zones', labelKey: 'nav.pricingZones', href: 'pricing-zones.html', icon: 'prices.svg' },
      { key: 'pricing-policies', labelKey: 'nav.pricingPolicies', href: 'pricing-policies.html', icon: 'policies.svg' },
    ],
  },
  {
    // Read-only — kept apart from the screens where money moves.
    labelKey: 'nav.reporting',
    items: [
      { key: 'reports', labelKey: 'nav.reports', href: 'reports.html', icon: 'reports.svg' },
      { key: 'reconciliation', labelKey: 'nav.reconciliation', href: 'reconciliation.html', icon: 'money.svg' },
    ],
  },
  {
    labelKey: 'nav.administration',
    items: [
      { key: 'audit-log', labelKey: 'nav.auditLog', href: 'audit-log.html', icon: 'file-checked.svg' },
      { key: 'admin-users', labelKey: 'nav.adminUsers', href: 'admin-users.html', icon: 'users.svg' },
    ],
  },
];

/** Flat lookup of every nav destination by key. */
export const NAV_INDEX = Object.fromEntries(
  NAV_SECTIONS.flatMap((section) => section.items).map((item) => [item.key, item]),
);
