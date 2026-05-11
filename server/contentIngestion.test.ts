import { afterEach, describe, expect, it, vi } from "vitest";

const pdfGetTextMock = vi.fn(async () => ({ text: "업로드 PDF 본문입니다. 장학금 신청 마감일은 2026년 5월 31일이며 제출 서류는 신청서입니다." }));
const pdfDestroyMock = vi.fn(async () => undefined);

vi.mock("pdf-parse", () => ({
  PDFParse: vi.fn().mockImplementation(() => ({
    getText: pdfGetTextMock,
    destroy: pdfDestroyMock,
  })),
}));

import { enrichAiProjectInput } from "./contentIngestion";

describe("contentIngestion", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    pdfGetTextMock.mockClear();
    pdfDestroyMock.mockClear();
  });

  it("사용자가 업로드한 PDF 본문을 분석 문서 텍스트와 소스 라벨로 병합한다", async () => {
    const buffer = Buffer.from("%PDF-1.7\nfake pdf bytes for mocked parser");

    const enriched = await enrichAiProjectInput({
      projectType: "notice",
      query: "장학금 신청 마감일과 제출 서류를 알려 주세요.",
      documentText: "직접 입력한 추가 메모",
      uploadedPdf: {
        fileName: "scholarship.pdf",
        mimeType: "application/pdf",
        sizeBytes: buffer.byteLength,
        base64Data: buffer.toString("base64"),
      },
    });

    expect(pdfGetTextMock).toHaveBeenCalledTimes(1);
    expect(pdfDestroyMock).toHaveBeenCalledTimes(1);
    expect(enriched.documentText).toContain("직접 입력한 추가 메모");
    expect(enriched.documentText).toContain("업로드 PDF 본문입니다");
    expect(enriched.uploadedSourceLabel).toContain("업로드 PDF · scholarship.pdf");
  });

  it("공지사항 URL의 HTML 본문을 추출해 분석 문서 텍스트로 병합한다", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(
          "<html><head><title>학과 공지</title></head><body><main><h1>현장실습 모집</h1><p>신청 마감은 2026년 6월 7일이며 이력서와 자기소개서를 제출해야 합니다.</p></main></body></html>",
          { status: 200, headers: { "content-type": "text/html" } },
        ),
      ),
    );

    const enriched = await enrichAiProjectInput({
      projectType: "notice",
      query: "현장실습 신청 마감일과 제출 서류를 알려 주세요.",
      sourceUrl: "https://example.edu/notices/internship",
    });

    expect(enriched.documentText).toContain("학과 공지");
    expect(enriched.documentText).toContain("신청 마감은 2026년 6월 7일");
    expect(enriched.uploadedSourceLabel).toContain("공지사항 URL · example.edu");
    expect(enriched.uploadedSourceUrl).toBe("https://example.edu/notices/internship");
  });

  it("내부 네트워크 URL과 PDF가 아닌 파일 업로드를 거부한다", async () => {
    await expect(
      enrichAiProjectInput({
        projectType: "notice",
        query: "공지사항을 분석해 주세요.",
        sourceUrl: "http://127.0.0.1/private-notice",
      }),
    ).rejects.toThrow("내부 네트워크");

    const buffer = Buffer.from("plain text file bytes");
    await expect(
      enrichAiProjectInput({
        projectType: "notice",
        query: "공지사항을 분석해 주세요.",
        uploadedPdf: {
          fileName: "notice.txt",
          mimeType: "text/plain",
          sizeBytes: buffer.byteLength,
          base64Data: buffer.toString("base64"),
        },
      }),
    ).rejects.toThrow("PDF 파일만");
  });
});
