// Keep direct file:// play and the classic renderer working during the migration.
import * as simulation from "./index.ts";

Object.assign(window, { FortSimulation: simulation, FortCore: simulation });
