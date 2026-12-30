// Where the app sends photos. This is the address of your QuranLens server on Vercel.
// It is not secret: the Anthropic API key lives only on the server, never in the app.
const SERVER = "https://quranlens-backend.vercel.app";
export const API_URL = `${SERVER}/api/reflect`;
export const REPORT_URL = `${SERVER}/api/report`;
export const PRIVACY_URL = `${SERVER}/privacy`;
