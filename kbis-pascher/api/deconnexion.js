import { fermerSession, route } from './_commun.js';
export default route('POST', async ({ req, res }) => { await fermerSession(req, res); return {}; });
