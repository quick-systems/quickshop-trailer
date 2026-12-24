import { createContext, useContext, useMemo, useState } from "react";

export { asset as filmAsset } from "./core/asset";

// State a scene pins inside the site's components, keyed "File.name" (the loader routes their useState here).
type Values = Record<string, unknown>;
const Context = createContext<Values>({});

export const Film: React.FC<{ state: Values; children: React.ReactNode }> = ({ state, children }) => {
  const parent = useContext(Context);
  const value = useMemo(() => ({ ...parent, ...state }), [parent, state]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
};

const ignore = () => undefined;

export function useFilmState<T>(scope: string, name: string, initial: T | (() => T)) {
  const values = useContext(Context);
  const own = useState<T>(initial);
  const key = `${scope}.${name}`;
  return Object.prototype.hasOwnProperty.call(values, key) ? [values[key] as T, ignore] : own;
}

export function useFilmValue<T>(key: string, fallback: T): T {
  const values = useContext(Context);
  return Object.prototype.hasOwnProperty.call(values, key) ? (values[key] as T) : fallback;
}

// Requests of the live app never answer in the film: everything on screen comes from the scene.
export const filmFetch = () => new Promise<never>(ignore);
