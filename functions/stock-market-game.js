// GET /stock-market-game: search landing page (Hinglish). Logic in _lib/seo.js.
import { landingHandler } from "./_lib/seo.js";
export const onRequestGet = landingHandler("hinglish", "market");
