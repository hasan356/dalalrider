// GET /hi/ride/<slug>. Logic in _lib/seo.js.
import { stockHandler } from "../../_lib/seo.js";
export const onRequestGet = stockHandler("hi");
