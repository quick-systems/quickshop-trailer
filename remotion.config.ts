import { Config } from "@remotion/cli/config";
import { webpackFilm } from "./scripts/webpack-film.cjs";

Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
Config.overrideWebpackConfig(webpackFilm);
