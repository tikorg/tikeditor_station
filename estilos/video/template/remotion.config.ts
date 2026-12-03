import { Config } from "@remotion/cli/config";
import webpackOverride from "./webpack.mjs";

Config.overrideWebpackConfig(webpackOverride);
// the node_modules of a job is the image's (read-only): no webpack cache in it
Config.setCachingEnabled(false);
