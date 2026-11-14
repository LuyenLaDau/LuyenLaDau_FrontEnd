// Access tokens live only for this page lifetime. The HttpOnly refresh cookie
// restores a session after reload without exposing the refresh token to JS.
let accessToken: string | null = null;
let tokenGeneration = 0;

// Remove access tokens created by older frontend releases. Their readable
// refresh cookie is replaced by the server's HttpOnly cookie on first refresh.
if (typeof window !== "undefined") {
  localStorage.removeItem(AUTH_STORAGE_KEYS.ACCESS_TOKEN);
}

export const getAccessToken = () => accessToken;
export const getTokenGeneration = () => tokenGeneration;
export const setAccessToken = (token: string) => { accessToken = token; tokenGeneration++; };
export const clearAccessToken = () => { accessToken = null; tokenGeneration++; };
import { AUTH_STORAGE_KEYS } from "../constants";

