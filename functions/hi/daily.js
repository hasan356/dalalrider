// GET /hi/daily. Logic in _lib/seo.js.
import { dailyHandler } from "../_lib/seo.js";
export const onRequestGet = dailyHandler("hi");
