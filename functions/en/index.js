// GET /en/: home in the en language variant. Logic in _lib/seo.js.
import { homeHandler } from "../_lib/seo.js";
export const onRequestGet = homeHandler("en");
