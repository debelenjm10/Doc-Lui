export async function apiRequest(path, { method = "GET", body } = {}) {
  const headers = {};
  let requestBody = body;
  if (body !== undefined && !(body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
    requestBody = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers,
      body: requestBody,
      credentials: "same-origin"
    });
  } catch {
    throw new Error("Unable to reach the Doc Lui API. Check that the server is running.");
  }

  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error(`The API returned an invalid response (${response.status}).`);
  }
  if (!response.ok) throw new Error(result.error || `The request failed (${response.status}).`);
  return result;
}
