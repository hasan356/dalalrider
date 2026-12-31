// GET /hi/seekho/<term>: one glossary word. Logic in _lib/content.js.
import { termHandler } from "../../_lib/content.js";
export const onRequestGet = termHandler("hi");
