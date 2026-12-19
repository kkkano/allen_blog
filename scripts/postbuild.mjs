import rss from './rss.mjs'
import llms from './llms.mjs'
import { ensureBlogTables } from './blog-tables.mjs'

async function postbuild() {
  await rss()
  await llms()
  if (process.env.VERCEL_ENV === 'production') {
    await ensureBlogTables()
  }
}

await postbuild()
