// src/lib/api.ts
import axios from "axios";

// 기본값: env가 비어있으면 ""(동일 오리진/프록시 사용)
// 값이 있으면 그걸 baseURL로 사용
const baseURL = import.meta.env.VITE_API_BASE_URL || "";

export const api = axios.create({
    baseURL: baseURL,
    // timeout: 20000,
    headers: { "Content-Type": "application/json" },
});
