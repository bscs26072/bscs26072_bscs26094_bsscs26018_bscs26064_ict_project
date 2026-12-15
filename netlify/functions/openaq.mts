import { handleOpenAqRequest } from '../../api/openaq'

/*
  the netlify version of the openaq forwarding step. it runs the same handler as
  vercel (api/openaq.ts) and reads the secret key from the OPENAQ_API_KEY setting.
*/
export default (request: Request) => handleOpenAqRequest(request, process.env.OPENAQ_API_KEY)

export const config = { path: '/openaq/*', method: 'GET' }
