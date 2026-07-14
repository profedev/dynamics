import { createRandom } from "../lib/random.js";
import { customerNames, legalEntities, productTemplates, warehouses } from "./catalog.js";

function isoDate(date) {
  return date.toISOString().slice(0, 10);
}

function monthStart(date) {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-01`;
}

function round(value, decimals = 2) {
  return Number(Number(value).toFixed(decimals));
}

function safeDivide(numerator, denominator) {
  return denominator === 0 ? 0 : numerator / denominator;
}

export function generateDataset({ seed = 365, months = 24, invoiceCount = 720 } = {}) {
  const random = createRandom(seed);
  const today = new Date();
  const endDate = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate(), 23, 59, 59));
  const startDate = new Date(endDate);
  startDate.setUTCMonth(startDate.getUTCMonth() - Number(months));

  const products = [];
  for (const entity of legalEntities) {
    productTemplates.forEach((template, index) => {
      const [ProductName, ProductCategory, Brand, baseCost, basePrice, UnitSymbol] = template;
      const entityFactor = entity.dataAreaId === "SORN" ? 1.03 : 1;
      products.push({
        dataAreaId: entity.dataAreaId,
        ItemNumber: `ITEM-${String(index + 1).padStart(4, "0")}`,
        ProductName,
        ProductCategory,
        Brand,
        StandardCost: round(baseCost * entityFactor),
        BaseSalesPrice: round(basePrice * entityFactor),
        UnitSymbol
      });
    });
  }

  const customers = [];
  for (const entity of legalEntities) {
    customerNames.forEach((name, index) => {
      const customerType = name.includes("Mostrador") ? "RETAIL" : name.includes("Digital") ? "DIGITAL" : "B2B";
      customers.push({
        dataAreaId: entity.dataAreaId,
        CustomerAccount: `CUST-${String(index + 1).padStart(5, "0")}`,
        CustomerName: name,
        CustomerGroupId: customerType,
        SalesRegion: entity.dataAreaId === "SORN" ? "NORTE" : "CENTRO",
        Channel: customerType === "DIGITAL" ? "ECOMMERCE" : customerType === "B2B" ? "MAYORISTA" : "TIENDA",
        CurrencyCode: "MXN"
      });
    });
  }

  const salesPeople = ["Ana López", "Carlos Méndez", "Fernanda Ruiz", "Jorge Salas", "María Torres", "Luis Navarro"];
  const channels = ["TIENDA", "TIENDA", "TIENDA", "ECOMMERCE", "MAYORISTA"];
  const headers = [];
  const lines = [];
  const inventoryTransactions = [];

  for (let i = 1; i <= Number(invoiceCount); i += 1) {
    const entity = random.pick(legalEntities);
    const entityWarehouses = warehouses.filter((row) => row.dataAreaId === entity.dataAreaId);
    const warehouse = random.pick(entityWarehouses);
    const salesChannel = random.pick(channels);
    const entityCustomers = customers.filter((row) => row.dataAreaId === entity.dataAreaId && row.Channel === salesChannel);
    const fallbackCustomers = customers.filter((row) => row.dataAreaId === entity.dataAreaId);
    const customer = random.pick(entityCustomers.length ? entityCustomers : fallbackCustomers);
    const invoiceDate = random.dateBetween(startDate, endDate);
    const isCreditNote = random.bool(0.045);
    const invoiceNumber = `${entity.dataAreaId}-${isCreditNote ? "CN" : "INV"}-${String(i).padStart(7, "0")}`;
    const salesOrderNumber = `${entity.dataAreaId}-SO-${String(i).padStart(7, "0")}`;

    headers.push({
      dataAreaId: entity.dataAreaId,
      InvoiceNumber: invoiceNumber,
      SalesOrderNumber: salesOrderNumber,
      InvoiceDate: isoDate(invoiceDate),
      CustomerAccount: customer.CustomerAccount,
      CurrencyCode: entity.CurrencyCode,
      WarehouseId: warehouse.WarehouseId,
      SalesChannel: salesChannel,
      SalesPerson: random.pick(salesPeople),
      DocumentType: isCreditNote ? "CreditNote" : "Invoice",
      PostingStatus: "Posted",
      CostCenter: warehouse.CostCenter
    });

    const lineCount = random.int(1, 5);
    const entityProducts = products.filter((row) => row.dataAreaId === entity.dataAreaId);

    for (let lineNumber = 1; lineNumber <= lineCount; lineNumber += 1) {
      const product = random.pick(entityProducts);
      const quantityBase = product.UnitSymbol === "KG" ? random.decimal(0.5, 12, 2) : random.int(1, salesChannel === "MAYORISTA" ? 45 : 8);
      const quantity = isCreditNote ? -quantityBase : quantityBase;
      const priceFactor = salesChannel === "MAYORISTA" ? random.decimal(0.82, 0.93, 4) : random.decimal(0.96, 1.08, 4);
      const unitPrice = round(product.BaseSalesPrice * priceFactor);
      const grossAmount = round(quantity * unitPrice);
      const discountRate = salesChannel === "MAYORISTA" ? random.decimal(0.03, 0.12, 4) : random.bool(0.35) ? random.decimal(0.01, 0.08, 4) : 0;
      const discountAmount = round(grossAmount * discountRate);
      const netAmount = round(grossAmount - discountAmount);
      const taxAmount = round(netAmount * 0.16);
      const costFactor = random.decimal(0.96, 1.08, 4);
      const costAmount = round(quantity * product.StandardCost * costFactor);
      const inventoryTransactionId = `${entity.dataAreaId}-IT-${String(i).padStart(7, "0")}-${String(lineNumber).padStart(2, "0")}`;

      lines.push({
        dataAreaId: entity.dataAreaId,
        InvoiceNumber: invoiceNumber,
        LineNumber: lineNumber,
        ItemNumber: product.ItemNumber,
        Quantity: quantity,
        UnitPrice: unitPrice,
        GrossAmount: grossAmount,
        DiscountAmount: discountAmount,
        NetAmount: netAmount,
        TaxAmount: taxAmount,
        CostAmount: costAmount,
        InventoryTransactionId: inventoryTransactionId
      });

      inventoryTransactions.push({
        dataAreaId: entity.dataAreaId,
        InventoryTransactionId: inventoryTransactionId,
        ItemNumber: product.ItemNumber,
        InvoiceNumber: invoiceNumber,
        WarehouseId: warehouse.WarehouseId,
        TransactionDate: isoDate(invoiceDate),
        Quantity: round(-quantity),
        PhysicalCostAmount: costAmount,
        FinancialCostAmount: costAmount,
        StatusIssue: isCreditNote ? "Purchased" : "Sold"
      });
    }
  }

  headers.sort((a, b) => a.InvoiceDate.localeCompare(b.InvoiceDate) || a.InvoiceNumber.localeCompare(b.InvoiceNumber));

  const revenueByBucket = new Map();
  for (const line of lines) {
    const header = headers.find((row) => row.dataAreaId === line.dataAreaId && row.InvoiceNumber === line.InvoiceNumber);
    const key = `${line.dataAreaId}|${monthStart(new Date(`${header.InvoiceDate}T00:00:00Z`))}|${header.WarehouseId}`;
    revenueByBucket.set(key, round((revenueByBucket.get(key) ?? 0) + line.NetAmount));
  }

  const expenseTypes = [
    ["Freight", 0.018, "NetSales"],
    ["SalesCommission", 0.012, "NetSales"],
    ["Marketing", 0.009, "NetSales"],
    ["StoreOperations", 0.028, "NetSales"],
    ["Energy", 0.011, "NetSales"]
  ];
  const allocatedExpenses = [];

  for (const [key, revenue] of revenueByBucket.entries()) {
    const [dataAreaId, AccountingMonth, WarehouseId] = key.split("|");
    const warehouse = warehouses.find((row) => row.dataAreaId === dataAreaId && row.WarehouseId === WarehouseId);
    for (const [ExpenseType, rate, AllocationDriver] of expenseTypes) {
      const variability = random.decimal(0.9, 1.12, 4);
      allocatedExpenses.push({
        dataAreaId,
        AccountingMonth,
        WarehouseId,
        CostCenter: warehouse.CostCenter,
        ExpenseType,
        ExpenseAmount: round(Math.abs(revenue) * rate * variability),
        AllocationDriver
      });
    }
  }

  const headersByKey = new Map(headers.map((row) => [`${row.dataAreaId}|${row.InvoiceNumber}`, row]));
  const productsByKey = new Map(products.map((row) => [`${row.dataAreaId}|${row.ItemNumber}`, row]));
  const customersByKey = new Map(customers.map((row) => [`${row.dataAreaId}|${row.CustomerAccount}`, row]));
  const warehousesByKey = new Map(warehouses.map((row) => [`${row.dataAreaId}|${row.WarehouseId}`, row]));

  const totalExpenseByBucket = new Map();
  for (const expense of allocatedExpenses) {
    const key = `${expense.dataAreaId}|${expense.AccountingMonth}|${expense.WarehouseId}`;
    totalExpenseByBucket.set(key, round((totalExpenseByBucket.get(key) ?? 0) + expense.ExpenseAmount));
  }

  const profitabilityView = lines.map((line) => {
    const header = headersByKey.get(`${line.dataAreaId}|${line.InvoiceNumber}`);
    const product = productsByKey.get(`${line.dataAreaId}|${line.ItemNumber}`);
    const customer = customersByKey.get(`${line.dataAreaId}|${header.CustomerAccount}`);
    const warehouse = warehousesByKey.get(`${line.dataAreaId}|${header.WarehouseId}`);
    const accountingMonth = monthStart(new Date(`${header.InvoiceDate}T00:00:00Z`));
    const bucketKey = `${line.dataAreaId}|${accountingMonth}|${header.WarehouseId}`;
    const bucketRevenue = revenueByBucket.get(bucketKey) ?? 0;
    const bucketExpense = totalExpenseByBucket.get(bucketKey) ?? 0;
    const allocatedExpenseAmount = round(bucketExpense * safeDivide(line.NetAmount, bucketRevenue));
    const grossMarginAmount = round(line.NetAmount - line.CostAmount);
    const operatingProfitAmount = round(grossMarginAmount - allocatedExpenseAmount);

    return {
      dataAreaId: line.dataAreaId,
      InvoiceNumber: line.InvoiceNumber,
      LineNumber: line.LineNumber,
      InvoiceDate: header.InvoiceDate,
      AccountingMonth: accountingMonth,
      SalesOrderNumber: header.SalesOrderNumber,
      DocumentType: header.DocumentType,
      CustomerAccount: header.CustomerAccount,
      CustomerName: customer.CustomerName,
      CustomerGroupId: customer.CustomerGroupId,
      ItemNumber: line.ItemNumber,
      ProductName: product.ProductName,
      ProductCategory: product.ProductCategory,
      Brand: product.Brand,
      WarehouseId: header.WarehouseId,
      WarehouseName: warehouse.WarehouseName,
      City: warehouse.City,
      State: warehouse.State,
      StoreFormat: warehouse.StoreFormat,
      CostCenter: header.CostCenter,
      SalesChannel: header.SalesChannel,
      SalesPerson: header.SalesPerson,
      CurrencyCode: header.CurrencyCode,
      Quantity: line.Quantity,
      GrossAmount: line.GrossAmount,
      DiscountAmount: line.DiscountAmount,
      NetAmount: line.NetAmount,
      CostAmount: line.CostAmount,
      GrossMarginAmount: grossMarginAmount,
      GrossMarginPct: round(safeDivide(grossMarginAmount, line.NetAmount) * 100, 4),
      AllocatedExpenseAmount: allocatedExpenseAmount,
      OperatingProfitAmount: operatingProfitAmount,
      OperatingMarginPct: round(safeDivide(operatingProfitAmount, line.NetAmount) * 100, 4)
    };
  });

  return {
    LegalEntities: legalEntities,
    Warehouses: warehouses,
    Customers: customers,
    Products: products,
    SalesInvoiceHeaders: headers,
    SalesInvoiceLines: lines,
    InventoryTransactions: inventoryTransactions,
    AllocatedExpenses: allocatedExpenses,
    ProfitabilityView: profitabilityView
  };
}
