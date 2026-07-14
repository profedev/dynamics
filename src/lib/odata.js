import { requestOrigin } from "./request-url.js";

const DEFAULT_PAGE_SIZE = Number(process.env.DEFAULT_PAGE_SIZE ?? 100);
const MAX_PAGE_SIZE = Number(process.env.MAX_PAGE_SIZE ?? 1000);

function parseLiteral(rawValue) {
  const value = rawValue.trim();
  if ((value.startsWith("'") && value.endsWith("'")) || (value.startsWith('"') && value.endsWith('"'))) {
    return value.slice(1, -1).replace(/''/g, "'");
  }
  if (/^null$/i.test(value)) return null;
  if (/^(true|false)$/i.test(value)) return value.toLowerCase() === "true";
  if (/^-?\d+(\.\d+)?$/.test(value)) return Number(value);
  return value;
}

function comparable(value) {
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value)) {
    const time = Date.parse(value);
    return Number.isNaN(time) ? value : time;
  }
  return value;
}

function compare(left, operator, right) {
  const a = comparable(left);
  const b = comparable(right);
  switch (operator) {
    case "eq": return a === b;
    case "ne": return a !== b;
    case "gt": return a > b;
    case "ge": return a >= b;
    case "lt": return a < b;
    case "le": return a <= b;
    default: return false;
  }
}

function filterRows(rows, filterExpression) {
  if (!filterExpression) return rows;
  const conditions = filterExpression.split(/\s+and\s+/i).map((part) => part.trim()).filter(Boolean);

  return rows.filter((row) => conditions.every((condition) => {
    const functionMatch = condition.match(/^(contains|startswith|endswith)\(([A-Za-z0-9_]+),\s*(['"].*['"])\)$/i);
    if (functionMatch) {
      const [, fn, field, rawValue] = functionMatch;
      const current = String(row[field] ?? "").toLowerCase();
      const searched = String(parseLiteral(rawValue)).toLowerCase();
      if (fn.toLowerCase() === "contains") return current.includes(searched);
      if (fn.toLowerCase() === "startswith") return current.startsWith(searched);
      return current.endsWith(searched);
    }

    const comparisonMatch = condition.match(/^([A-Za-z0-9_]+)\s+(eq|ne|gt|ge|lt|le)\s+(.+)$/i);
    if (!comparisonMatch) {
      throw new Error(`Filtro no soportado: ${condition}`);
    }
    const [, field, operator, rawValue] = comparisonMatch;
    if (!(field in row)) return false;
    return compare(row[field], operator.toLowerCase(), parseLiteral(rawValue));
  }));
}

function orderRows(rows, orderExpression) {
  if (!orderExpression) return rows;
  const clauses = orderExpression.split(",").map((clause) => {
    const [field, direction = "asc"] = clause.trim().split(/\s+/);
    return { field, direction: direction.toLowerCase() === "desc" ? -1 : 1 };
  });

  return [...rows].sort((left, right) => {
    for (const { field, direction } of clauses) {
      const a = comparable(left[field]);
      const b = comparable(right[field]);
      if (a < b) return -1 * direction;
      if (a > b) return 1 * direction;
    }
    return 0;
  });
}

function selectFields(rows, selectExpression) {
  if (!selectExpression) return rows;
  const fields = selectExpression.split(",").map((field) => field.trim()).filter(Boolean);
  return rows.map((row) => Object.fromEntries(fields.filter((field) => field in row).map((field) => [field, row[field]])));
}

function buildNextLink(req, nextSkip, top) {
  const url = new URL(`${requestOrigin(req)}${req.originalUrl}`);
  url.searchParams.set("$skip", String(nextSkip));
  url.searchParams.set("$top", String(top));
  return url.toString();
}

export function queryEntity(rows, req) {
  const requestedTop = Number(req.query.$top ?? DEFAULT_PAGE_SIZE);
  const top = Math.min(Math.max(Number.isFinite(requestedTop) ? requestedTop : DEFAULT_PAGE_SIZE, 1), MAX_PAGE_SIZE);
  const requestedSkip = Number(req.query.$skip ?? 0);
  const skip = Math.max(Number.isFinite(requestedSkip) ? requestedSkip : 0, 0);

  const filtered = filterRows(rows, req.query.$filter);
  const ordered = orderRows(filtered, req.query.$orderby);
  const page = ordered.slice(skip, skip + top);
  const selected = selectFields(page, req.query.$select);

  const payload = { value: selected };
  if (String(req.query.$count).toLowerCase() === "true") {
    payload["@odata.count"] = filtered.length;
  }
  if (skip + top < filtered.length) {
    payload["@odata.nextLink"] = buildNextLink(req, skip + top, top);
  }
  return payload;
}
