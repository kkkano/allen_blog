import { neon } from '@neondatabase/serverless'

const databaseUrl = process.env.DATABASE_URL

export const database = databaseUrl ? neon(databaseUrl) : null
