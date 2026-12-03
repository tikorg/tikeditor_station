/* O template não instala @types/react-dom: só o que a legenda usa. */
declare module "react-dom" {
  export function flushSync<R>(fn: () => R): R;
}
