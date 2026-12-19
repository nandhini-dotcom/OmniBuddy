import { checkProduction } from "../config/productionChecks.js";

// Usage (from the server folder):  node scripts/checkProduction.js
const { errors, warnings } = checkProduction();

console.log("\n--- Production check ---");
if (errors.length === 0 && warnings.length === 0) console.log("Everything looks ready.");
errors.forEach((item) => console.log(`PROBLEM  ${item}`));
warnings.forEach((item) => console.log(`warning  ${item}`));
console.log(errors.length > 0 ? "\nFix the problems above before you deploy.\n" : "\nNo blocking problems.\n");

process.exit(errors.length > 0 ? 1 : 0);