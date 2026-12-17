import { proxy } from "../../proxy.js";
// ChatGPT's domain check token; any other path answers 404 from the Worker.
export const onRequest = proxy;
