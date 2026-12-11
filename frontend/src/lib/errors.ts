import { isApiError } from "./api";

// FastAPI puts the reason for an error in `detail`: a string, or a list of validation errors.
function readDetail(data: unknown): unknown {
  return typeof data === "object" && data !== null && "detail" in data ? data.detail : undefined;
}

export function getErrorMessage(
  error: unknown,
  fallback = "Something went wrong. Please try again.",
): string {
  if (isApiError(error)) {
    if (!error.response) {
      return "Can't reach the server. Please try again later.";
    }
    const detail = readDetail(error.response.data);
    if (typeof detail === "string") {
      return detail;
    }
    if (Array.isArray(detail)) {
      const first: unknown = detail[0];
      if (
        typeof first === "object" &&
        first !== null &&
        "msg" in first &&
        typeof first.msg === "string"
      ) {
        return first.msg.replace(/^Value error, /, "");
      }
    }
  }
  return fallback;
}
