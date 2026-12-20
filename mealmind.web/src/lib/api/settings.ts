import { UserSettings } from "@/types/settings";
type Fetcher = <T>(path: string, options?: RequestInit) => Promise<T>;

export function getMySettings(authFetch: Fetcher) {
  return authFetch<UserSettings>("/settings/mine");
}
export function updateMySettings(authFetch: Fetcher, settings: UserSettings) {
  return authFetch<UserSettings>("/settings/mine", {
    method: "PUT",
    body: JSON.stringify(settings),
  });
}
