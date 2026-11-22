import { AUTH_STORAGE_KEYS } from "../constants";

// Both tokens live in HttpOnly cookies. JS tracks only session presence.
let active = false;
let tokenGeneration = 0;

// Remove access tokens created by older frontend releases.
if (typeof window !== "undefined") {
  localStorage.removeItem(AUTH_STORAGE_KEYS.ACCESS_TOKEN);
}

export const hasSession = () => active;
export const getTokenGeneration = () => tokenGeneration;
export const setSession = () => { active = true; tokenGeneration++; };
export const clearSession = () => { active = false; tokenGeneration++; };

