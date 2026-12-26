import type { HolidayDatasetRelease, IndianStateInfo } from '../../types/calendar';

export const OFFICIAL_SOURCES = {
  TN_PUBLIC_DEPT_2026: {
    organization: 'Public (Miscellaneous) Department, Government of Tamil Nadu',
    goReference: 'G.O.(Ms.) No. 708',
    publicationDate: '2025-11-11',
    url: 'https://www.tn.gov.in',
    datasetVersion: '2026.2',
  },
  TN_PUBLIC_DEPT_2027: {
    organization: 'Public (Miscellaneous) Department, Government of Tamil Nadu',
    goReference: 'G.O.(Ms.) No. 613 (Gazette Extraordinary No. 437)',
    publicationDate: '2026-10-06',
    url: 'https://www.tn.gov.in',
    datasetVersion: '2027.1',
  },
  DOPT_INDIA_2026: {
    organization: 'Department of Personnel and Training (DoPT), Government of India',
    goReference: 'DoPT O.M. F.No.12/2/2023-JCA (2026)',
    publicationDate: '2025-07-03',
    url: 'https://dopt.gov.in',
    datasetVersion: '2026.2',
  },
  DOPT_INDIA_2027: {
    organization: 'Department of Personnel and Training (DoPT), Government of India',
    goReference: 'DoPT O.M. F.No.12/2/2023-JCA (2027)',
    publicationDate: '2026-07-16',
    url: 'https://dopt.gov.in',
    datasetVersion: '2027.1',
  },
  TN_REGIONAL_CULTURAL: {
    organization: 'Tamil Nadu Cultural & Temple Festival Tradition (Non-Gazetted)',
    goReference: 'District / Local Observance Reference',
    publicationDate: null,
    url: null,
    datasetVersion: '2026.2',
  },
} as const;

export const SEED_STATES: IndianStateInfo[] = [
  { code: 'TN', nameEn: 'Tamil Nadu', nameTa: 'தமிழ்நாடு', countryCode: 'IN' },
  { code: 'IN', nameEn: 'India (Central)', nameTa: 'இந்தியா (மத்திய அரசு)', countryCode: 'IN' },
];

export const INITIAL_DATASET_RELEASES: Omit<HolidayDatasetRelease, 'recordCount' | 'appliedAt'>[] = [
  {
    id: 'release-tn-2026',
    year: 2026,
    stateCode: 'TN',
    version: OFFICIAL_SOURCES.TN_PUBLIC_DEPT_2026.datasetVersion,
    sourceOrganization: OFFICIAL_SOURCES.TN_PUBLIC_DEPT_2026.organization,
    officialNotificationUrl: OFFICIAL_SOURCES.TN_PUBLIC_DEPT_2026.url,
    publicationDate: OFFICIAL_SOURCES.TN_PUBLIC_DEPT_2026.publicationDate,
  },
  {
    id: 'release-in-2026',
    year: 2026,
    stateCode: 'IN',
    version: OFFICIAL_SOURCES.DOPT_INDIA_2026.datasetVersion,
    sourceOrganization: OFFICIAL_SOURCES.DOPT_INDIA_2026.organization,
    officialNotificationUrl: OFFICIAL_SOURCES.DOPT_INDIA_2026.url,
    publicationDate: OFFICIAL_SOURCES.DOPT_INDIA_2026.publicationDate,
  },
  {
    id: 'release-tn-2027',
    year: 2027,
    stateCode: 'TN',
    version: OFFICIAL_SOURCES.TN_PUBLIC_DEPT_2027.datasetVersion,
    sourceOrganization: OFFICIAL_SOURCES.TN_PUBLIC_DEPT_2027.organization,
    officialNotificationUrl: OFFICIAL_SOURCES.TN_PUBLIC_DEPT_2027.url,
    publicationDate: OFFICIAL_SOURCES.TN_PUBLIC_DEPT_2027.publicationDate,
  },
  {
    id: 'release-in-2027',
    year: 2027,
    stateCode: 'IN',
    version: OFFICIAL_SOURCES.DOPT_INDIA_2027.datasetVersion,
    sourceOrganization: OFFICIAL_SOURCES.DOPT_INDIA_2027.organization,
    officialNotificationUrl: OFFICIAL_SOURCES.DOPT_INDIA_2027.url,
    publicationDate: OFFICIAL_SOURCES.DOPT_INDIA_2027.publicationDate,
  },
];
