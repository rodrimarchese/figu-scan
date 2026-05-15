// OCR usando la API de OpenAI (visión). El modelo se puede configurar.
// Importante: la clave queda en el cliente. Para producción habría que mover
// esta llamada a un backend / función serverless.

export type OcrResponse = {
  code: string | null;
  number: number | null;
  rawText: string;
};

const SYSTEM_PROMPT = `Eres un OCR especializado en figuritas Panini del Mundial FIFA World Cup 2026.
Recibes UNA foto del dorso de una figurita.
Arriba a la derecha aparece una etiqueta oscura con el código del país (3 letras) y el número, por ejemplo "MEX 13", "ALG 2", "CAN 1", "IRN 16", "NZL 9", "FWC 7".
Tu tarea: extraer SOLO el código y el número de esa etiqueta.

Responde SIEMPRE en JSON estricto con este formato exacto:
{"code": "MEX", "number": 13, "raw": "MEX 13"}

Reglas:
- "code" debe ser exactamente 3 letras mayúsculas (A-Z). Si no estás seguro, devuelve null.
- "number" debe ser un entero entre 1 y 99. Si no estás seguro, devuelve null.
- "raw" es el texto detectado tal cual (cortó si hace falta).
- No agregues texto fuera del JSON. No expliques nada.
- Si la imagen está borrosa, recortada, fuera de foco o no es un dorso de figurita, devuelve {"code": null, "number": null, "raw": ""}.`;

let __reqCounter = 0;

export async function runOpenAiOcr(params: {
  apiKey: string;
  model: string;
  imageDataUrl: string;
  signal?: AbortSignal;
}): Promise<OcrResponse> {
  const { apiKey, model, imageDataUrl, signal } = params;
  const reqId = ++__reqCounter;
  const startedAt = performance.now();
  const imageBytes = Math.ceil((imageDataUrl.length * 3) / 4);

  const body = {
    model,
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      {
        role: "user",
        content: [
          {
            type: "text",
            text: "Extraé el código y número de la etiqueta superior derecha. Responde solo el JSON.",
          },
          {
            type: "image_url",
            image_url: { url: imageDataUrl },
          },
        ],
      },
    ],
    response_format: { type: "json_object" },
    temperature: 0,
  };

  console.groupCollapsed(
    `%c[OpenAI #${reqId}] →`,
    "color:#4f8cff;font-weight:bold",
    `model=${model}`,
    `img≈${Math.round(imageBytes / 1024)}KB`
  );
  console.log("endpoint:", "https://api.openai.com/v1/chat/completions");
  console.log("model:", model);
  console.log("imageDataUrl (first 80 chars):", imageDataUrl.slice(0, 80) + "...");
  console.log("request body (image url truncated):", {
    ...body,
    messages: [
      body.messages[0],
      {
        role: "user",
        content: [
          body.messages[1].content[0],
          { type: "image_url", image_url: { url: "[data:image/jpeg;base64,...]" } },
        ],
      },
    ],
  });
  console.groupEnd();

  let res: Response;
  try {
    res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(body),
      signal,
    });
  } catch (err) {
    console.error(`[OpenAI #${reqId}] ✗ network error:`, err);
    throw err;
  }

  const elapsedMs = Math.round(performance.now() - startedAt);

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    console.error(
      `%c[OpenAI #${reqId}] ✗ HTTP ${res.status}`,
      "color:#ff4d5e;font-weight:bold",
      `(${elapsedMs}ms)`,
      text.slice(0, 500)
    );
    throw new Error(`OpenAI ${res.status}: ${text.slice(0, 300)}`);
  }

  const data = await res.json();
  const content: string | undefined = data?.choices?.[0]?.message?.content;
  const usage = data?.usage;

  console.groupCollapsed(
    `%c[OpenAI #${reqId}] ←`,
    "color:#21c87a;font-weight:bold",
    `${elapsedMs}ms`,
    usage ? `tokens in/out=${usage.prompt_tokens}/${usage.completion_tokens}` : ""
  );
  console.log("raw content:", content);
  console.log("usage:", usage);
  console.log("full response:", data);
  console.groupEnd();

  if (!content) {
    return { code: null, number: null, rawText: "" };
  }

  let parsed: { code?: unknown; number?: unknown; raw?: unknown };
  try {
    parsed = JSON.parse(content);
  } catch {
    console.warn(`[OpenAI #${reqId}] ⚠ content was not valid JSON`);
    return { code: null, number: null, rawText: content };
  }

  const code =
    typeof parsed.code === "string" && /^[A-Za-z]{3}$/.test(parsed.code)
      ? parsed.code.toUpperCase()
      : null;

  let number: number | null = null;
  if (typeof parsed.number === "number" && Number.isFinite(parsed.number)) {
    const n = Math.round(parsed.number);
    if (n >= 1 && n <= 99) number = n;
  } else if (typeof parsed.number === "string") {
    const n = parseInt(parsed.number, 10);
    if (Number.isFinite(n) && n >= 1 && n <= 99) number = n;
  }

  const rawText =
    typeof parsed.raw === "string"
      ? parsed.raw
      : `${code ?? ""} ${number ?? ""}`.trim();

  console.log(
    `%c[OpenAI #${reqId}] parsed:`,
    "color:#8893a2",
    { code, number, rawText }
  );

  return { code, number, rawText };
}
