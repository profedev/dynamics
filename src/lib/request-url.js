function firstForwardedValue(value) {
  return String(value ?? "").split(",")[0].trim();
}

export function requestOrigin(req) {
  const forwardedProto = firstForwardedValue(req.get("x-forwarded-proto"));
  const forwardedHost = firstForwardedValue(req.get("x-forwarded-host"));
  const protocol = forwardedProto || req.protocol || "http";
  const host = forwardedHost || req.get("host");
  return `${protocol}://${host}`;
}
