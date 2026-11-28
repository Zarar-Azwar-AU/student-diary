import { writeFileSync } from 'node:fs'
import { buildSeedPlan } from '../worker/src/seed/plan'
import { planToSql } from '../worker/src/seed/sql'

const sql = planToSql(buildSeedPlan(new Date()))
writeFileSync(new URL('../drizzle/seed.sql', import.meta.url), sql)
console.log('Wrote drizzle/seed.sql')
