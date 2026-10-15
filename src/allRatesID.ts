import { mylog } from "./helper";
import { getObject } from "./redis";
import { IAllRatesID } from "./types/rates";

let lastGood: IAllRatesID | null = null;
let lastGoodAt = 0;

/**
 * `allRatesID` from Redis with a memory fallback. While the parser reloads (every ~2-3 min, or
 * after a network blip) the key is missing for a while and the API used to answer `{}` — the
 * front cached that and baked 404s into every direction page (incident 2026-10-14). Serve the
 * last non-empty copy instead; `null` only before the very first successful read.
 */
export const getAllRatesIDStable = async (): Promise<IAllRatesID | null> => {
  const fresh = (await getObject("allRatesID")) as IAllRatesID | null;
  if (fresh && Object.keys(fresh).length) {
    lastGood = fresh;
    lastGoodAt = Date.now();
    return fresh;
  }
  if (lastGood) {
    mylog(
      `[allRatesID] missing in Redis, serving the last good copy from ${new Date(lastGoodAt).toISOString()}`,
      "warning"
    );
    return lastGood;
  }
  mylog("[allRatesID] missing in Redis and no previous copy yet", "warning");
  return null;
};
