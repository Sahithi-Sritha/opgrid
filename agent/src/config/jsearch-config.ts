// JSearch API Configuration for India-focused tech opportunities
// Optimized for Basic plan limit: 200 requests/month

export interface JSearchQuery {
  query: string
  country?: string
  date_posted?: 'all' | 'today' | '3days' | 'week' | 'month'
  employment_types?: string
  work_from_home?: boolean
  num_pages?: number
}

// Search queries optimized for Indian CSE students
export const JSEARCH_QUERIES: JSearchQuery[] = [
  {
    query: 'Software Engineering Intern',
    country: 'in',
    date_posted: 'month',
    employment_types: 'INTERN,FULLTIME',
    num_pages: 1,
  },
  {
    query: 'Frontend Developer Intern',
    country: 'in',
    date_posted: 'month',
    employment_types: 'INTERN',
    num_pages: 1,
  },
  {
    query: 'Backend Developer Intern',
    country: 'in',
    date_posted: 'month',
    employment_types: 'INTERN',
    num_pages: 1,
  },
  {
    query: 'Python Developer Intern',
    country: 'in',
    date_posted: 'month',
    employment_types: 'INTERN',
    num_pages: 1,
  },
  {
    query: 'Machine Learning Intern',
    country: 'in',
    date_posted: 'month',
    employment_types: 'INTERN',
    num_pages: 1,
  },
]

// Maximum results to process per scraper run (avoid exceeding API limits)
export const MAX_JSEARCH_RESULTS_PER_RUN = Number.parseInt(
  process.env.MAX_JSEARCH_RESULTS_PER_RUN || '20',
  10
)

// Maximum queries to execute per run (conserve API credits)
// Default: 1 query per run to stay within Free tier (200 requests/month)
// With 6-hour schedule (4 runs/day): 1 × 4 × 30 = 120 requests/month
export const MAX_JSEARCH_QUERIES_PER_RUN = Number.parseInt(
  process.env.MAX_JSEARCH_QUERIES_PER_RUN || '1',
  10
)

// API request timeout in milliseconds
export const JSEARCH_TIMEOUT = 15000
