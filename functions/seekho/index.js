// GET /seekho: Seekho glossary index. Logic in _lib/content.js.
import { seekhoHandler } from "../_lib/content.js";
export const onRequestGet = seekhoHandler("hinglish");
