/** Turn any failed request into one sentence for the user. */
export function errorMessage(error, fallback = "Something went wrong. Please try again.") {
  if (error?.userMessage) return error.userMessage;
  if (!error?.response) {
    return error?.isAxiosError
      ? "Can't reach the server. Check your connection and try again."
      : fallback;
  }

  const { detail } = error.response.data ?? {};
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail) && detail.length) {
    // FastAPI validation errors: [{ loc: ["body", "field"], msg }]
    return detail
      .map(({ loc = [], msg = "" }) => {
        const field = loc.filter((part) => part !== "body").join(" ").replaceAll("_", " ");
        const text = msg.replace(/^Value error, /, "");
        return field ? `${field[0].toUpperCase()}${field.slice(1)}: ${text}` : text;
      })
      .join(". ");
  }
  return fallback;
}
