/** The built web under `vite preview`, proxying /api to the E2E backend (plan v1.0, decision 6). */
export const WEB_URL = "http://localhost:4174";
/** The E2E backend's API; Playwright waits for its health check. */
export const API_URL = "http://127.0.0.1:5100";
/** Captured emails and price drops; the backend listens on 127.0.0.1 only. */
export const CONTROL_URL = "http://127.0.0.1:5199";
