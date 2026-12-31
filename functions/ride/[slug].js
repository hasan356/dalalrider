// GET /ride/<slug>: one indexable page per stock (Hinglish). Logic in _lib/seo.js.
import { stockHandler } from "../_lib/seo.js";
export const onRequestGet = stockHandler("hinglish");
