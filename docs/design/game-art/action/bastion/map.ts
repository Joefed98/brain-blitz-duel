import { VALLEY_ROUTES, VALLEY_RIVER, VALLEY_BRIDGE } from "../../../../../../src/lib/arcade/bastionValley";
await Bun.write(process.argv[2]!, JSON.stringify({ routes: VALLEY_ROUTES, river: VALLEY_RIVER, bridge: VALLEY_BRIDGE }));
