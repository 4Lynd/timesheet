import { HttpApi } from "./httpApi";
import { MockApi } from "./mockApi";
import type { Api } from "./api";

let api: Api;

if (import.meta.env.VITE_USE_MOCK === "true") {
  api = new MockApi();
} else {
  api = new HttpApi();
}

export { api };
export type { Api };