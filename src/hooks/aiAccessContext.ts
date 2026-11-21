import { createContext, useContext } from "react";
export const AiAccessContext = createContext({ allowed: true, message: "" });
export const useAiAccess = () => useContext(AiAccessContext);
