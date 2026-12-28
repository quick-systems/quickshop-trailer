export { asset as filmAsset } from "./core/asset";

// Requests of the live app never answer in the film: everything on screen comes from the scene.
export const filmFetch = () => new Promise<never>(() => undefined);
