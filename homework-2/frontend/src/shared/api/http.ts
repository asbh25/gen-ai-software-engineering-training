export async function request<T>(
  path: string,
  method = "GET",
  body?: unknown,
): Promise<T> {
  const options: RequestInit = { method };
  if (body instanceof FormData) options.body = body;
  else if (body !== undefined) {
    options.headers = { "Content-Type": "application/json" };
    options.body = JSON.stringify(body);
  }
  const response = await fetch(path, options);
  if (response.status === 204) return undefined as T;
  const data = await response.json();
  if (!response.ok)
    throw new Error(
      data.error +
        (data.fields
          ? " · " +
            Object.entries(data.fields)
              .map(([k, v]) => `${k}: ${v}`)
              .join("; ")
          : ""),
    );
  return data as T;
}
