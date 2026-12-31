// GET /hi/: home in the hi language variant. Logic in _lib/seo.js.
import { homeHandler } from "../_lib/seo.js";
export const onRequestGet = homeHandler("hi");
