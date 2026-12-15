import { createCloudApp } from '../cloud.mjs'
export default { fetch: createCloudApp(process.env) }
