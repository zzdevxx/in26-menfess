import { withBasePath } from "@/lib/site";

/** fetch() for app API routes, aware of the deployment basePath (e.g. /menfess). */
export function apiFetch(path: string, init?: RequestInit): Promise<Response> {
  return fetch(withBasePath(path), init);
}
