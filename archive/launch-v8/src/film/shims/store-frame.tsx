import { Storefront } from "../core/store";
import { Viewport } from "../core/viewport";
import { useFilmValue } from "../state";

type Settings = { name?: string; logo?: string; scroll?: number };

// The editor shows the store in an iframe; here the same store renders in place, with the scene's settings on it.
export const StoreFrame: React.FC<{ src: string; width: number; height: number; scale?: number }> = ({ src, width, height, scale = 1 }) => {
  const settings = useFilmValue<Settings>("store.settings", {});
  const [, , , , locale, theme, palette] = src.split("/");
  return (
    <div style={{ position: "absolute", left: 0, top: 0 }}>
      <Viewport width={width} height={height} scale={scale} scroll={settings.scroll ?? 0}>
        <Storefront theme={theme} palette={palette} locale={locale} name={settings.name} logo={settings.logo} />
      </Viewport>
    </div>
  );
};

export const StoreViewer = () => null;
