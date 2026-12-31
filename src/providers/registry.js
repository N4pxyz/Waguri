// Central registry for upstream addons.
import { getAddons, getSubtitleAddons } from "../config.js";

export { getAddons, getSubtitleAddons };

export function getAllProviderNames(env) {
  return [
    ...getAddons(env).map(addon => addon.name),
    ...getSubtitleAddons(env).map(addon => addon.name)
  ];
}
