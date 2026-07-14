import assert from "node:assert/strict";
import test from "node:test";
import { createApp } from "../src/app.js";

async function withServer(callback) {
  const app = createApp({ seed: 123, months: 12, invoiceCount: 80 });
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  const address = server.address();
  try {
    await callback(`http://127.0.0.1:${address.port}`);
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
}

test("health devuelve conteos", async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/health`);
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.status, "ok");
    assert.equal(body.recordCounts.SalesInvoiceHeaders, 80);
    assert.ok(body.recordCounts.ProfitabilityView >= 80);
  });
});

test("service document lista las entidades", async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/data`);
    const body = await response.json();
    assert.ok(body.value.some((entity) => entity.name === "ProfitabilityView"));
    assert.ok(body.value.some((entity) => entity.name === "SalesInvoiceLines"));
  });
});

test("soporta top, count y nextLink", async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/data/Products?$top=5&$count=true`);
    const body = await response.json();
    assert.equal(body.value.length, 5);
    assert.equal(body["@odata.count"], 48);
    assert.ok(body["@odata.nextLink"].includes("%24skip=5"));
  });
});

test("soporta filtro, select y orderby", async () => {
  await withServer(async (baseUrl) => {
    const url = new URL(`${baseUrl}/data/ProfitabilityView`);
    url.searchParams.set("$filter", "dataAreaId eq 'SORM' and SalesChannel eq 'ECOMMERCE'");
    url.searchParams.set("$select", "dataAreaId,SalesChannel,InvoiceDate,NetAmount");
    url.searchParams.set("$orderby", "InvoiceDate desc");
    url.searchParams.set("$top", "20");
    const response = await fetch(url);
    const body = await response.json();
    assert.ok(body.value.length > 0);
    assert.ok(body.value.every((row) => row.dataAreaId === "SORM" && row.SalesChannel === "ECOMMERCE"));
    assert.deepEqual(Object.keys(body.value[0]), ["dataAreaId", "SalesChannel", "InvoiceDate", "NetAmount"]);
  });
});

test("la vista de rentabilidad mantiene las fórmulas", async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/data/ProfitabilityView?$top=1`);
    const body = await response.json();
    const row = body.value[0];
    assert.equal(row.GrossMarginAmount, Number((row.NetAmount - row.CostAmount).toFixed(2)));
    assert.equal(row.OperatingProfitAmount, Number((row.GrossMarginAmount - row.AllocatedExpenseAmount).toFixed(2)));
  });
});


test("usa encabezados forwarded para URLs públicas en Vercel", async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/data/Products?$top=1`, {
      headers: {
        "x-forwarded-proto": "https",
        "x-forwarded-host": "demo-dynamics.vercel.app"
      }
    });
    const body = await response.json();
    assert.ok(body["@odata.nextLink"].startsWith("https://demo-dynamics.vercel.app/"));
    assert.ok(body["@odata.context"].startsWith("https://demo-dynamics.vercel.app/"));
  });
});
