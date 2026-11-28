import axios, { AxiosError } from 'axios'
import { Opportunity } from '../config/supabase'
import {
  JSEARCH_QUERIES,
  MAX_JSEARCH_RESULTS_PER_RUN,
  MAX_JSEARCH_QUERIES_PER_RUN,
  JSEARCH_TIMEOUT,
} from '../config/jsearch-config'

const BASE_URL = process.env.OPENWEBNINJA_BASE_URL || 'https://api.openwebninja.com/jsearch'
const API_KEY = process.env.OPENWEBNINJA_API_KEY

interface JSearchJob {
  job_id?: string
  job_title?: string
  employer_name?: string
  job_apply_link?: string
  job_description?: string
  job_city?: string
  job_state?: string
  job_country?: string
  job_employment_type?: string
  job_employment_types?: string[]
  job_posted_at_datetime_utc?: string
  job_is_remote?: boolean
  job_salary_currency?: string
  job_salary_period?: string
  job_min_salary?: number
  job_max_salary?: number
  job_required_experience?: {
    required_experience_in_months?: number
  }
}

interface JSearchResponse {
  status?: string
  data?: {
    jobs?: JSearchJob[]
    cursor?: string
  }
  error?: string
}

export async function scrapeJSearch(): Promise<Opportunity[]> {
  const opportunities: Opportunity[] = []

  if (!API_KEY) {
    console.error('  ✗ JSearch: OPENWEBNINJA_API_KEY not configured')
    return opportunities
  }

  const queriesToRun = JSEARCH_QUERIES.slice(0, MAX_JSEARCH_QUERIES_PER_RUN)
  console.log(`  → Running JSearch with ${queriesToRun.length} queries (limit: ${MAX_JSEARCH_QUERIES_PER_RUN})`)

  for (const searchQuery of queriesToRun) {
    try {
      const params: Record<string, string | number | boolean> = {
        query: searchQuery.query,
      }

      if (searchQuery.country) params.country = searchQuery.country
      if (searchQuery.date_posted) params.date_posted = searchQuery.date_posted
      if (searchQuery.employment_types) params.employment_types = searchQuery.employment_types
      if (searchQuery.work_from_home !== undefined) params.work_from_home = searchQuery.work_from_home
      if (searchQuery.num_pages) params.num_pages = searchQuery.num_pages

      console.log(`    → Searching: "${searchQuery.query}" in ${searchQuery.country || 'all countries'}`)

      const response = await axios.get<JSearchResponse>(`${BASE_URL}/search-v2`, {
        params,
        headers: {
          'x-api-key': API_KEY,
          'User-Agent': 'OpGrid/1.0',
        },
        timeout: JSEARCH_TIMEOUT,
      })

      if (response.data.status === 'OK' && response.data.data?.jobs && Array.isArray(response.data.data.jobs)) {
        const jobs = response.data.data.jobs.slice(0, MAX_JSEARCH_RESULTS_PER_RUN)
        console.log(`      ✓ Retrieved ${jobs.length} jobs`)

        for (const job of jobs) {
          const opportunity = transformJSearchJob(job)
          if (opportunity) {
            opportunities.push(opportunity)
          }
        }
      } else {
        console.warn(`      ⚠️ Unexpected response format for query: ${searchQuery.query}`)
      }

      // Rate limiting: small delay between queries to respect API limits
      await sleep(500)
    } catch (error) {
      handleJSearchError(error, searchQuery.query)
    }
  }

  console.log(`  → JSearch collected ${opportunities.length} opportunities`)
  return opportunities
}

function transformJSearchJob(job: JSearchJob): Opportunity | null {
  try {
    if (!job.job_title || !job.employer_name || !job.job_apply_link) {
      return null
    }

    // Build location string
    const locationParts = [job.job_city, job.job_state, job.job_country]
      .filter(Boolean)
      .filter((part) => part !== 'IN' && part !== 'India') // Avoid redundant "India, India"
    const location = locationParts.length > 0 ? locationParts.join(', ') : 'India'

    // Format stipend/salary
    let stipend: string | null = null
    if (job.job_min_salary && job.job_max_salary && job.job_salary_currency) {
      const currency = job.job_salary_currency === 'INR' ? '₹' : job.job_salary_currency
      const period = job.job_salary_period === 'MONTH' ? '/month' : job.job_salary_period === 'YEAR' ? '/year' : ''
      stipend = `${currency}${job.job_min_salary.toLocaleString()}-${job.job_max_salary.toLocaleString()}${period}`
    } else if (job.job_min_salary && job.job_salary_currency) {
      const currency = job.job_salary_currency === 'INR' ? '₹' : job.job_salary_currency
      const period = job.job_salary_period === 'MONTH' ? '/month' : job.job_salary_period === 'YEAR' ? '/year' : ''
      stipend = `${currency}${job.job_min_salary.toLocaleString()}+${period}`
    }

    // Determine category based on employment type
    let category: 'internship' | 'research' | null = null
    const employmentTypes = job.job_employment_types || []
    if (employmentTypes.includes('INTERN') || job.job_employment_type === 'Internship') {
      category = 'internship'
    }

    return {
      title: job.job_title,
      company: job.employer_name,
      source: 'jsearch',
      url: job.job_apply_link,
      description: job.job_description || null,
      tags: [],
      deadline: null, // JSearch doesn't provide deadline info
      stipend,
      location,
      is_remote: job.job_is_remote || false,
      category,
      raw_html: null,
    }
  } catch (error) {
    console.error('    ✗ Error transforming JSearch job:', error instanceof Error ? error.message : 'Unknown error')
    return null
  }
}

function handleJSearchError(error: unknown, query: string): void {
  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<{ error?: string; message?: string }>
    
    if (axiosError.response) {
      const status = axiosError.response.status
      const errorMsg = axiosError.response.data?.error || axiosError.response.data?.message || 'Unknown error'
      
      if (status === 429) {
        console.error(`      ✗ Rate limit exceeded for query: "${query}"`)
      } else if (status === 401 || status === 403) {
        console.error(`      ✗ Authentication failed (check OPENWEBNINJA_API_KEY)`)
      } else {
        console.error(`      ✗ API error (${status}) for query "${query}": ${errorMsg}`)
      }
    } else if (axiosError.code === 'ECONNABORTED') {
      console.error(`      ✗ Request timeout for query: "${query}"`)
    } else {
      console.error(`      ✗ Network error for query "${query}":`, axiosError.message)
    }
  } else {
    console.error(`      ✗ Unexpected error for query "${query}":`, error instanceof Error ? error.message : String(error))
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}
