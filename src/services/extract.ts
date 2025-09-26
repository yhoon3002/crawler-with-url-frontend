// src/services/extract.ts
import { api } from "../lib/api";

export interface ExtractStructuredResp {
    title: string;
    content: string;
    lead_image_url?: string | null;
    source_url: string;
    document_type?: string | null;
    keywords?: string[] | null;
}

export interface ProgressEvent {
    status: "crawling" | "parsing" | "ai_processing" | "done" | "error";
    progress?: number;
    message?: string;
    data?: ExtractStructuredResp;
}

export async function extractStructuredWithProgress(
    url: string,
    onProgress: (event: ProgressEvent) => void
): Promise<ExtractStructuredResp> {
    const response = await fetch(
        `${import.meta.env.VITE_API_BASE_URL}/extract_structured_stream`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                url: url,
                keep_images: false,
                language: "ko",
            }),
        }
    );

    const reader = response.body?.getReader();
    const decoder = new TextDecoder();

    if (!reader) {
        throw new Error("스트림을 읽을 수 없습니다");
    }

    let result: ExtractStructuredResp | null = null;

    while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const text = decoder.decode(value);
        const lines = text.split("\n");

        for (const line of lines) {
            if (line.startsWith("data: ")) {
                const jsonStr = line.slice(6);
                try {
                    const event: ProgressEvent = JSON.parse(jsonStr);
                    onProgress(event);

                    if (event.status === "done" && event.data) {
                        result = event.data;
                    }
                } catch (e) {
                    console.error("JSON 파싱 오류:", e);
                }
            }
        }
    }

    if (!result) {
        throw new Error("결과를 받지 못했습니다");
    }

    return result;
}

// 기존 방식 (진행 상황 없음)
export async function extractStructured(p: {
    url: string;
    signal?: AbortSignal;
}): Promise<ExtractStructuredResp> {
    const { data } = await api.post(
        "/extract_structured",
        {
            url: p.url,
            keep_images: false,
            language: "ko",
        },
        {
            signal: p.signal,
        }
    );
    return data;
}
