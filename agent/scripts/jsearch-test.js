/**
 * JSearch Integration Test
 * Tests the OpenWebNinja JSearch scraper independently
 * 
 * Usage: node scripts/jsearch-test.js
 */

require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') })
const path = require('path')

// Verify environment variables
if (!process.env.OPENWEBNINJA_API_KEY) {
  console.error('❌ OPENWEBNINJA_API_KEY not found in .env')
  process.exit(1)
}

console.log('✅ Environment variables loaded')
console.log(`   Base URL: ${process.env.OPENWEBNINJA_BASE_URL || 'https://api.openwebninja.com/jsearch'}`)
console.log(`   API Key: ${process.env.OPENWEBNINJA_API_KEY ? '***' + process.env.OPENWEBNINJA_API_KEY.slice(-4) : 'NOT SET'}`)
console.log('')

// Import the compiled scraper
const { scrapeJSearch } = require('../dist/scrapers/jsearch')

async function testJSearch() {
  console.log('🧪 Testing JSearch scraper...')
  console.log('─'.repeat(60))
  
  try {
    const startTime = Date.now()
    const opportunities = await scrapeJSearch()
    const duration = ((Date.now() - startTime) / 1000).toFixed(2)
    
    console.log('')
    console.log('─'.repeat(60))
    console.log(`✅ Test completed in ${duration}s`)
    console.log(`📊 Found ${opportunities.length} opportunities`)
    
    if (opportunities.length > 0) {
      console.log('')
      console.log('Sample opportunities:')
      opportunities.slice(0, 3).forEach((opp, index) => {
        console.log(`\n${index + 1}. ${opp.title}`)
        console.log(`   Company: ${opp.company}`)
        console.log(`   Location: ${opp.location}`)
        console.log(`   Remote: ${opp.is_remote ? 'Yes' : 'No'}`)
        console.log(`   Stipend: ${opp.stipend || 'Not specified'}`)
        console.log(`   Category: ${opp.category || 'Not specified'}`)
        console.log(`   URL: ${opp.url}`)
      })
      
      if (opportunities.length > 3) {
        console.log(`\n... and ${opportunities.length - 3} more`)
      }
    } else {
      console.log('\n⚠️  No opportunities found. This could mean:')
      console.log('   - API key is invalid')
      console.log('   - Rate limit exceeded')
      console.log('   - No matching jobs in the configured searches')
      console.log('   - API endpoint or response format changed')
    }
    
  } catch (error) {
    console.error('\n❌ Test failed:', error.message)
    if (error.response) {
      console.error(`   Status: ${error.response.status}`)
      console.error(`   Response:`, error.response.data)
    }
    process.exit(1)
  }
}

console.log('⚙️  Make sure you have built the TypeScript code first:')
console.log('   cd agent && npm run build')
console.log('')

testJSearch().catch(error => {
  console.error('Fatal error:', error)
  process.exit(1)
})
