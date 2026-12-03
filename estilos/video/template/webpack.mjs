// The webpack override of this project (Tailwind). remotion.config.ts and the station's render
// engine both use it. Webpack's cache is off everywhere: Remotion puts it in node_modules/.cache,
// and the node_modules of a job is the image's, read-only.
import { enableTailwind } from "@remotion/tailwind";

export default function webpackOverride(config) {
  return enableTailwind(config);
}
