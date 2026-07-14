const entityDefinitions = {
  LegalEntities: {
    type: "LegalEntity",
    key: ["dataAreaId"],
    properties: {
      dataAreaId: "Edm.String", LegalEntityName: "Edm.String", CurrencyCode: "Edm.String", CountryRegionId: "Edm.String"
    }
  },
  Warehouses: {
    type: "Warehouse",
    key: ["dataAreaId", "WarehouseId"],
    properties: {
      dataAreaId: "Edm.String", WarehouseId: "Edm.String", WarehouseName: "Edm.String", City: "Edm.String", State: "Edm.String", StoreFormat: "Edm.String", CostCenter: "Edm.String"
    }
  },
  Customers: {
    type: "Customer",
    key: ["dataAreaId", "CustomerAccount"],
    properties: {
      dataAreaId: "Edm.String", CustomerAccount: "Edm.String", CustomerName: "Edm.String", CustomerGroupId: "Edm.String", SalesRegion: "Edm.String", Channel: "Edm.String", CurrencyCode: "Edm.String"
    }
  },
  Products: {
    type: "Product",
    key: ["dataAreaId", "ItemNumber"],
    properties: {
      dataAreaId: "Edm.String", ItemNumber: "Edm.String", ProductName: "Edm.String", ProductCategory: "Edm.String", Brand: "Edm.String", StandardCost: "Edm.Decimal", BaseSalesPrice: "Edm.Decimal", UnitSymbol: "Edm.String"
    }
  },
  SalesInvoiceHeaders: {
    type: "SalesInvoiceHeader",
    key: ["dataAreaId", "InvoiceNumber"],
    properties: {
      dataAreaId: "Edm.String", InvoiceNumber: "Edm.String", SalesOrderNumber: "Edm.String", InvoiceDate: "Edm.Date", CustomerAccount: "Edm.String", CurrencyCode: "Edm.String", WarehouseId: "Edm.String", SalesChannel: "Edm.String", SalesPerson: "Edm.String", DocumentType: "Edm.String", PostingStatus: "Edm.String", CostCenter: "Edm.String"
    }
  },
  SalesInvoiceLines: {
    type: "SalesInvoiceLine",
    key: ["dataAreaId", "InvoiceNumber", "LineNumber"],
    properties: {
      dataAreaId: "Edm.String", InvoiceNumber: "Edm.String", LineNumber: "Edm.Int32", ItemNumber: "Edm.String", Quantity: "Edm.Decimal", UnitPrice: "Edm.Decimal", GrossAmount: "Edm.Decimal", DiscountAmount: "Edm.Decimal", NetAmount: "Edm.Decimal", TaxAmount: "Edm.Decimal", CostAmount: "Edm.Decimal", InventoryTransactionId: "Edm.String"
    }
  },
  InventoryTransactions: {
    type: "InventoryTransaction",
    key: ["dataAreaId", "InventoryTransactionId"],
    properties: {
      dataAreaId: "Edm.String", InventoryTransactionId: "Edm.String", ItemNumber: "Edm.String", InvoiceNumber: "Edm.String", WarehouseId: "Edm.String", TransactionDate: "Edm.Date", Quantity: "Edm.Decimal", PhysicalCostAmount: "Edm.Decimal", FinancialCostAmount: "Edm.Decimal", StatusIssue: "Edm.String"
    }
  },
  AllocatedExpenses: {
    type: "AllocatedExpense",
    key: ["dataAreaId", "AccountingMonth", "WarehouseId", "ExpenseType"],
    properties: {
      dataAreaId: "Edm.String", AccountingMonth: "Edm.Date", WarehouseId: "Edm.String", CostCenter: "Edm.String", ExpenseType: "Edm.String", ExpenseAmount: "Edm.Decimal", AllocationDriver: "Edm.String"
    }
  },
  ProfitabilityView: {
    type: "Profitability",
    key: ["dataAreaId", "InvoiceNumber", "LineNumber"],
    properties: {
      dataAreaId: "Edm.String", InvoiceNumber: "Edm.String", LineNumber: "Edm.Int32", InvoiceDate: "Edm.Date", AccountingMonth: "Edm.Date", SalesOrderNumber: "Edm.String", DocumentType: "Edm.String", CustomerAccount: "Edm.String", CustomerName: "Edm.String", CustomerGroupId: "Edm.String", ItemNumber: "Edm.String", ProductName: "Edm.String", ProductCategory: "Edm.String", Brand: "Edm.String", WarehouseId: "Edm.String", WarehouseName: "Edm.String", City: "Edm.String", State: "Edm.String", StoreFormat: "Edm.String", CostCenter: "Edm.String", SalesChannel: "Edm.String", SalesPerson: "Edm.String", CurrencyCode: "Edm.String", Quantity: "Edm.Decimal", GrossAmount: "Edm.Decimal", DiscountAmount: "Edm.Decimal", NetAmount: "Edm.Decimal", CostAmount: "Edm.Decimal", GrossMarginAmount: "Edm.Decimal", GrossMarginPct: "Edm.Decimal", AllocatedExpenseAmount: "Edm.Decimal", OperatingProfitAmount: "Edm.Decimal", OperatingMarginPct: "Edm.Decimal"
    }
  }
};

function xmlEscape(value) {
  return String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

export function serviceDocument(baseUrl) {
  return {
    "@odata.context": `${baseUrl}/$metadata`,
    value: Object.keys(entityDefinitions).map((name) => ({ name, kind: "EntitySet", url: name }))
  };
}

export function metadataXml() {
  const entityTypes = Object.values(entityDefinitions).map((definition) => {
    const keyXml = definition.key.map((name) => `<PropertyRef Name="${xmlEscape(name)}"/>`).join("");
    const propertiesXml = Object.entries(definition.properties)
      .map(([name, type]) => `<Property Name="${xmlEscape(name)}" Type="${xmlEscape(type)}" Nullable="false"/>`)
      .join("");
    return `<EntityType Name="${xmlEscape(definition.type)}"><Key>${keyXml}</Key>${propertiesXml}</EntityType>`;
  }).join("");

  const entitySets = Object.entries(entityDefinitions)
    .map(([name, definition]) => `<EntitySet Name="${xmlEscape(name)}" EntityType="DynamicsFO.Mock.${xmlEscape(definition.type)}"/>`)
    .join("");

  return `<?xml version="1.0" encoding="utf-8"?>
<edmx:Edmx Version="4.0" xmlns:edmx="http://docs.oasis-open.org/odata/ns/edmx">
  <edmx:DataServices>
    <Schema Namespace="DynamicsFO.Mock" xmlns="http://docs.oasis-open.org/odata/ns/edm">
      ${entityTypes}
      <EntityContainer Name="Container">${entitySets}</EntityContainer>
    </Schema>
  </edmx:DataServices>
</edmx:Edmx>`;
}

export function entityNames() {
  return Object.keys(entityDefinitions);
}
