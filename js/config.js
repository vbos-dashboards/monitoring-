/**
 * Dashboard configuration.
 * Override column names here if your Survey Solutions export uses different variable names.
 * Leave a value as '' to use auto-detection from column names.
 */
window.DASHBOARD_CONFIG = {
  appTitle: 'Household Income & Expenditure Survey Dashboard',
  /** Path to sample data loaded on first visit (relative to index.html). Set to '' to disable. */
  sampleDataUrl: 'data/sample_export.csv',
  /**
   * Force which column to use for each dimension. If your export uses different names,
   * set them here (must match the exact column header in your TAB/CSV).
   * Example: { province: 'Province_Name', supervisor: '__supervisor__Id' }
   */
  columnOverrides: {
    province: '',
    headquarters: '',
    supervisor: '',
    team: '',
    interviewer: '',
    ea: ''
  }
};
