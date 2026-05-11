import { TRPCError } from "@trpc/server";
import { PDFParse } from "pdf-parse";
import type { AiProjectInput } from "./aiProjectEngine";

export type UploadedPdfInput = {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  base64Data: string;
};

export type IngestibleAiProjectInput = AiProjectInput & {
  uploadedPdf?: UploadedPdfInput;
  sourceUrl?: string;
};

const MAX_PDF_BYTES = 8 * 1024 * 1024;
const MAX_URL_BYTES = 6 * 1024 * 1024;
const MAX_EXTRACTED_CHARS = 9000;
const REQUEST_TIMEOUT_MS = 10_000;

const privateHostPatterns = [
  /^localhost$/i,
  /^127\./,
  /^0\./,
  /^10\./,
  /^192\.168\./,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
  /^169\.254\./,
  /^::1$/,
  /\.local$/i,
];

const normalizeWhitespace = (text: string) => text.replace(/\s+/g, " ").trim();

const truncate = (text: string, limit = MAX_EXTRACTED_CHARS) => {
  const normalized = normalizeWhitespace(text);
  return normalized.length > limit ? `${normalized.slice(0, limit)}…` : normalized;
};

const decodeBasicEntities = (text: string) =>
  text
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");

const htmlToText = (html: string) => {
  const withoutScripts = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ");
  const title = withoutScripts.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "";
  const bodyText = withoutScripts
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|tr|h[1-6]|section|article)>/gi, "\n")
    .replace(/<[^>]+>/g, " ");
  return truncate(decodeBasicEntities(`${title}\n${bodyText}`));
};

const assertPublicHttpUrl = (rawUrl: string) => {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new TRPCError({ code: "BAD_REQUEST", message: "공지사항 URL 형식이 올바르지 않습니다." });
  }

  if (!["http:", "https:"].includes(parsed.protocol)) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "공지사항 URL은 http 또는 https 주소만 지원합니다." });
  }

  if (privateHostPatterns.some(pattern => pattern.test(parsed.hostname))) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "내부 네트워크 또는 로컬 주소는 분석할 수 없습니다." });
  }

  return parsed;
};

const parsePdfBuffer = async (buffer: Buffer, sourceLabel: string) => {
  if (buffer.byteLength > MAX_PDF_BYTES) {
    throw new TRPCError({ code: "PAYLOAD_TOO_LARGE", message: "PDF 파일은 8MB 이하만 업로드할 수 있습니다." });
  }

  if (!buffer.subarray(0, 5).toString("utf8").startsWith("%PDF")) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "업로드한 파일에서 PDF 헤더를 찾지 못했습니다." });
  }

  const parser = new PDFParse({ data: new Uint8Array(buffer) });
  try {
    const result = await parser.getText();
    const text = truncate(result.text);
    if (text.length < 20) {
      throw new TRPCError({ code: "BAD_REQUEST", message: `${sourceLabel}에서 분석 가능한 텍스트를 충분히 추출하지 못했습니다.` });
    }
    return text;
  } catch (error) {
    if (error instanceof TRPCError) throw error;
    throw new TRPCError({ code: "BAD_REQUEST", message: `${sourceLabel} PDF 텍스트 추출에 실패했습니다.` });
  } finally {
    await parser.destroy().catch(() => undefined);
  }
};

const parseUploadedPdf = async (uploadedPdf: UploadedPdfInput) => {
  const isPdfMime = uploadedPdf.mimeType === "application/pdf" || uploadedPdf.mimeType === "application/x-pdf";
  const isPdfName = uploadedPdf.fileName.toLowerCase().endsWith(".pdf");

  if (!isPdfMime && !isPdfName) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "PDF 파일만 업로드할 수 있습니다." });
  }

  if (uploadedPdf.sizeBytes > MAX_PDF_BYTES) {
    throw new TRPCError({ code: "PAYLOAD_TOO_LARGE", message: "PDF 파일은 8MB 이하만 업로드할 수 있습니다." });
  }

  const buffer = Buffer.from(uploadedPdf.base64Data, "base64");
  if (buffer.byteLength === 0 || Math.abs(buffer.byteLength - uploadedPdf.sizeBytes) > 8) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "PDF 파일 데이터가 손상되었거나 전송 중 누락되었습니다." });
  }

  return parsePdfBuffer(buffer, `업로드 PDF ${uploadedPdf.fileName}`);
};

const fetchUrlText = async (rawUrl: string) => {
  const parsed = assertPublicHttpUrl(rawUrl);
  let response: Response;
  try {
    response = await fetch(parsed.toString(), {
      redirect: "follow",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      headers: {
        "user-agent": "Mozilla/5.0 Manus AI Project Analyzer",
        accept: "text/html,application/pdf,text/plain;q=0.9,*/*;q=0.5",
      },
    });
  } catch {
    throw new TRPCError({ code: "BAD_REQUEST", message: "공지사항 URL을 가져오지 못했습니다. 접근 가능한 공개 URL인지 확인해 주세요." });
  }

  if (!response.ok) {
    throw new TRPCError({ code: "BAD_REQUEST", message: `공지사항 URL 요청이 실패했습니다. 상태 코드: ${response.status}` });
  }

  const contentLength = Number(response.headers.get("content-length") ?? 0);
  if (contentLength > MAX_URL_BYTES) {
    throw new TRPCError({ code: "PAYLOAD_TOO_LARGE", message: "URL 문서는 6MB 이하만 분석할 수 있습니다." });
  }

  const contentType = response.headers.get("content-type")?.toLowerCase() ?? "";
  const isPdf = contentType.includes("application/pdf") || parsed.pathname.toLowerCase().endsWith(".pdf");

  if (isPdf) {
    const arrayBuffer = await response.arrayBuffer();
    if (arrayBuffer.byteLength > MAX_PDF_BYTES) {
      throw new TRPCError({ code: "PAYLOAD_TOO_LARGE", message: "URL PDF는 8MB 이하만 분석할 수 있습니다." });
    }
    return parsePdfBuffer(Buffer.from(arrayBuffer), "URL PDF");
  }

  const htmlOrText = await response.text();
  if (htmlOrText.length > MAX_URL_BYTES) {
    throw new TRPCError({ code: "PAYLOAD_TOO_LARGE", message: "URL 문서는 6MB 이하만 분석할 수 있습니다." });
  }

  const extracted = htmlToText(htmlOrText);
  if (extracted.length < 20) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "공지사항 URL에서 분석 가능한 텍스트를 충분히 추출하지 못했습니다." });
  }
  return extracted;
};

export const enrichAiProjectInput = async (input: IngestibleAiProjectInput): Promise<AiProjectInput> => {
  const documentBlocks: string[] = [];
  const sourceLabels: string[] = [];

  if (input.documentText?.trim()) {
    documentBlocks.push(`[사용자 직접 입력]\n${input.documentText.trim()}`);
  }

  if (input.uploadedPdf) {
    const pdfText = await parseUploadedPdf(input.uploadedPdf);
    documentBlocks.push(`[사용자 업로드 PDF: ${input.uploadedPdf.fileName}]\n${pdfText}`);
    sourceLabels.push(`업로드 PDF · ${input.uploadedPdf.fileName}`);
  }

  if (input.sourceUrl?.trim()) {
    const parsed = assertPublicHttpUrl(input.sourceUrl.trim());
    const urlText = await fetchUrlText(parsed.toString());
    documentBlocks.push(`[사용자 제공 URL: ${parsed.toString()}]\n${urlText}`);
    sourceLabels.push(`공지사항 URL · ${parsed.hostname}`);
  }

  const { uploadedPdf: _uploadedPdf, sourceUrl: _sourceUrl, ...baseInput } = input;

  return {
    ...baseInput,
    documentText: truncate(documentBlocks.join("\n\n"), MAX_EXTRACTED_CHARS),
    uploadedSourceLabel: sourceLabels.join(" / ") || undefined,
    uploadedSourceUrl: input.sourceUrl?.trim() || undefined,
  };
};
