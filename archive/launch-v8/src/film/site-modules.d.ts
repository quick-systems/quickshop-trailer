// The product code is plain JavaScript; the film types only what it passes in.
declare module "@/*";
declare module "*.cjs" {
  export const toContainer: (css: string) => string;
}
