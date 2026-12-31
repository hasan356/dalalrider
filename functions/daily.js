// GET /daily: Daily Ride landing page (Hinglish); the game starts today's ride. Logic in _lib/seo.js.
import { dailyHandler } from "./_lib/seo.js";
export const onRequestGet = dailyHandler("hinglish");
