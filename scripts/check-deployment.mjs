const baseUrl = String(process.argv[2] ?? process.env.API_BASE_URL ?? "").replace(/\/$/, "");

if (!baseUrl) {
  console.error("Uso: npm run check:deploy -- https://tu-proyecto.vercel.app");
  process.exit(1);
}

const checks = [
  ["health", "/health"],
  ["service document", "/data"],
  ["metadata", "/data/$metadata"],
  ["profitability", "/data/ProfitabilityView?$top=2&$count=true"]
];

let failed = false;
for (const [name, path] of checks) {
  try {
    const response = await fetch(`${baseUrl}${path}`);
    const contentType = response.headers.get("content-type") ?? "";
    const body = contentType.includes("json") ? await response.json() : await response.text();
    const valid = response.ok && (name !== "profitability" || Array.isArray(body.value));
    console.log(`${valid ? "OK" : "ERROR"} ${response.status} ${name}: ${baseUrl}${path}`);
    if (!valid) failed = true;
  } catch (error) {
    failed = true;
    console.error(`ERROR ${name}: ${error.message}`);
  }
}

if (failed) process.exit(1);
