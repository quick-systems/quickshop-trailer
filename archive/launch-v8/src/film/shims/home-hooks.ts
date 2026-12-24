import { useViewportWidth } from "../core/viewport";
import { useFilmValue } from "../state";

const px = (value: string, unit: string) => Number(value) * (unit === "rem" ? 16 : 1);

export const useMedia = (query: string) => {
  const width = useViewportWidth();
  const max = /max-width:\s*([\d.]+)(px|rem)/.exec(query);
  const min = /min-width:\s*([\d.]+)(px|rem)/.exec(query);
  if (!max && !min) return false;
  return (!max || width <= px(max[1], max[2])) && (!min || width >= px(min[1], min[2]));
};
export const useReducedMotion = () => false;
export const useNear = () => true;
export const useSize = () => useFilmValue<{ width: number; height: number } | null>("hooks.size", null);
