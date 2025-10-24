export type HttpClientOptions = {
  baseUrl?: string;
  headers?: Record<string, string>;
};

export type RequestOptions = {
  headers?: Record<string, string>;
  signal?: AbortSignal;
};

export type JsonBody = Record<string, unknown> | unknown[];

export class HttpError extends Error {
  readonly status: number;
  readonly statusText: string;
  readonly url: string;
  readonly bodyText?: string;

  constructor(params: {
    status: number;
    statusText: string;
    url: string;
    message?: string;
    bodyText?: string;
  }) {
    super(params.message ?? `HTTP ${params.status} ${params.statusText}`);
    this.name = "HttpError";
    this.status = params.status;
    this.statusText = params.statusText;
    this.url = params.url;
    this.bodyText = params.bodyText;
  }
}

function joinUrl(baseUrl: string, path: string): string {
  if (!path) return baseUrl;
  const base = baseUrl.endsWith("/") ? baseUrl.slice(0, -1) : baseUrl;
  const tail = path.startsWith("/") ? path.slice(1) : path;
  return `${base}/${tail}`;
}

async function parseJsonSafe(res: Response): Promise<unknown> {
  const contentType = res.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) return undefined;
  try {
    return await res.json();
  } catch {
    return undefined;
  }
}

export function createHttpClient(options: HttpClientOptions = {}) {
  const baseUrl = options.baseUrl?.trim();
  if (!baseUrl) {
    throw new Error(
      "createHttpClient requires a baseUrl. Provide the Cycle API base URL via component props or environment configuration."
    );
  }
  const defaultHeaders = options.headers ?? {};

  async function handle(res: Response) {
    if (res.ok) {
      return res;
    }
    const bodyText = await res.text().catch(() => undefined);
    throw new HttpError({
      status: res.status,
      statusText: res.statusText,
      url: res.url,
      bodyText,
    });
  }

  return {
    baseUrl,

    async get(path: string, opts: RequestOptions = {}) {
      const url = joinUrl(baseUrl, path);
      const res = await fetch(url, {
        method: "GET",
        headers: { ...defaultHeaders, ...opts.headers },
        signal: opts.signal,
      });
      return handle(res);
    },

    async post(path: string, body?: JsonBody, opts: RequestOptions = {}) {
      const url = joinUrl(baseUrl, path);
      const headers = {
        "content-type": "application/json",
        ...defaultHeaders,
        ...opts.headers,
      };
      const res = await fetch(url, {
        method: "POST",
        headers,
        body: body == null ? undefined : JSON.stringify(body),
        signal: opts.signal,
      });
      return handle(res);
    },

    async json<T = unknown>(res: Response): Promise<T> {
      const data = await parseJsonSafe(res);
      if (data === undefined) throw new Error("Response is not JSON");
      return data as T;
    },
  };
}
