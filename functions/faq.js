// GET /faq: FAQ page. Logic in _lib/content.js.
import { faqHandler } from "./_lib/content.js";
export const onRequestGet = faqHandler("hinglish");
