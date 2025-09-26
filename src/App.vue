<template>
    <main class="p-6 max-w-4xl mx-auto">
        <div class="mb-8">
            <h1 class="text-3xl font-bold mb-2">웹 콘텐츠 추출기</h1>
            <p class="text-gray-600">URL을 입력해주세요.</p>
        </div>

        <form
            @submit.prevent="onSubmit"
            class="bg-white p-6 rounded-lg shadow-md"
        >
            <div class="flex flex-col gap-4">
                <input
                    v-model="url"
                    type="url"
                    required
                    class="w-full border border-gray-300 p-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="https://example.com/article"
                />
                <button
                    type="submit"
                    class="px-6 py-3 bg-blue-600 text-black rounded-lg hover:bg-blue-700 transition disabled:bg-gray-400"
                    :disabled="loading"
                >
                    {{ loading ? "추출 중..." : "콘텐츠 추출" }}
                </button>
            </div>
        </form>

        <!-- 애니메이션 로딩 -->
        <div v-if="loading" class="mt-8">
            <div
                class="bg-white p-8 rounded-lg shadow-md relative overflow-hidden"
            >
                <!-- 배경 애니메이션 -->
                <div
                    class="absolute inset-0 bg-gradient-to-r from-blue-50 via-purple-50 to-blue-50 animate-wave"
                ></div>

                <div class="relative z-10">
                    <!-- 중앙 스피너 -->
                    <div class="flex justify-center mb-6">
                        <div class="relative w-20 h-20">
                            <!-- 외곽 원 -->
                            <div
                                class="absolute inset-0 border-4 border-blue-200 rounded-full"
                            ></div>
                            <!-- 회전 원 1 -->
                            <div
                                class="absolute inset-0 border-4 border-transparent border-t-blue-600 rounded-full animate-spin"
                            ></div>
                            <!-- 회전 원 2 (반대방향) -->
                            <div
                                class="absolute inset-2 border-4 border-transparent border-t-purple-600 rounded-full animate-spin-reverse"
                            ></div>
                            <!-- 중앙 점 -->
                            <div
                                class="absolute inset-0 flex items-center justify-center"
                            >
                                <div
                                    class="w-3 h-3 bg-blue-600 rounded-full animate-pulse"
                                ></div>
                            </div>
                        </div>
                    </div>

                    <!-- 메시지 -->
                    <p
                        class="text-center text-gray-700 mb-6 text-lg font-medium animate-pulse"
                    >
                        {{ progressMessage }}
                    </p>

                    <!-- 프로그레스 바 -->
                    <div class="relative mb-6">
                        <div
                            class="w-full bg-gray-200 rounded-full h-4 overflow-hidden"
                        >
                            <div
                                class="h-4 rounded-full bg-gradient-to-r from-blue-400 via-purple-500 to-blue-600 transition-all duration-700 ease-out relative overflow-hidden"
                                :style="{ width: progress + '%' }"
                            >
                                <!-- 반짝이는 효과 -->
                                <div
                                    class="absolute inset-0 bg-white opacity-30 animate-shimmer"
                                ></div>
                            </div>
                        </div>
                        <span
                            class="absolute right-0 -top-7 text-blue-600 font-bold"
                            >{{ progress }}%</span
                        >
                    </div>

                    <!-- 파티클 효과 -->
                    <div class="flex justify-center gap-2">
                        <div
                            class="w-2 h-2 bg-blue-500 rounded-full animate-bounce"
                            style="animation-delay: 0s"
                        ></div>
                        <div
                            class="w-2 h-2 bg-purple-500 rounded-full animate-bounce"
                            style="animation-delay: 0.1s"
                        ></div>
                        <div
                            class="w-2 h-2 bg-blue-500 rounded-full animate-bounce"
                            style="animation-delay: 0.2s"
                        ></div>
                        <div
                            class="w-2 h-2 bg-purple-500 rounded-full animate-bounce"
                            style="animation-delay: 0.3s"
                        ></div>
                        <div
                            class="w-2 h-2 bg-blue-500 rounded-full animate-bounce"
                            style="animation-delay: 0.4s"
                        ></div>
                    </div>
                </div>
            </div>
        </div>

        <div
            v-if="err"
            class="mt-8 p-4 bg-red-50 border border-red-200 rounded-lg"
        >
            <p class="text-red-600">{{ err }}</p>
        </div>

        <article
            v-if="data"
            class="mt-8 bg-white rounded-lg shadow-lg p-8 animate-slideUp"
        >
            <div
                v-if="
                    data.document_type ||
                    (data.keywords && data.keywords.length)
                "
                class="mb-4 flex gap-4 items-center flex-wrap"
            >
                <span
                    v-if="data.document_type"
                    class="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm"
                >
                    {{ data.document_type }}
                </span>
                <div
                    v-if="data.keywords && data.keywords.length"
                    class="flex gap-2 flex-wrap"
                >
                    <span
                        v-for="keyword in data.keywords"
                        :key="keyword"
                        class="px-2 py-1 bg-gray-100 text-gray-600 rounded text-xs"
                    >
                        #{{ keyword }}
                    </span>
                </div>
            </div>

            <h1 class="text-3xl font-bold mb-4 text-gray-900">
                {{ data.title }}
            </h1>

            <div
                class="prose prose-lg max-w-none text-gray-700 leading-relaxed whitespace-pre-wrap"
            >
                {{ data.content }}
            </div>
        </article>
    </main>
</template>

<script setup lang="ts">
import { ref } from "vue";
import type { ExtractStructuredResp } from "./services/extract";
import { extractStructuredWithProgress } from "./services/extract";

const url = ref("");
const loading = ref(false);
const progress = ref(0);
const progressMessage = ref("");
const err = ref<string | null>(null);
const data = ref<ExtractStructuredResp | null>(null);

async function onSubmit() {
    loading.value = true;
    progress.value = 0;
    progressMessage.value = "시작 중...";
    err.value = null;
    data.value = null;

    try {
        const result = await extractStructuredWithProgress(
            url.value,
            (event) => {
                if (event.progress !== undefined) {
                    progress.value = event.progress;
                }
                if (event.message) {
                    progressMessage.value = event.message;
                }
            }
        );

        data.value = result;
    } catch (e: any) {
        err.value = e?.message || "추출 실패";
    } finally {
        loading.value = false;
    }
}
</script>

<style>
body {
    background-color: #f3f4f6;
}

/* 배경 물결 애니메이션 */
@keyframes wave {
    0%,
    100% {
        background-position: 0% 50%;
    }
    50% {
        background-position: 100% 50%;
    }
}

.animate-wave {
    background-size: 400% 400%;
    animation: wave 3s ease infinite;
}

/* 반대 회전 */
@keyframes spin-reverse {
    from {
        transform: rotate(360deg);
    }
    to {
        transform: rotate(0deg);
    }
}

.animate-spin-reverse {
    animation: spin-reverse 1s linear infinite;
}

/* 반짝이는 효과 */
@keyframes shimmer {
    0% {
        transform: translateX(-100%);
    }
    100% {
        transform: translateX(100%);
    }
}

.animate-shimmer {
    animation: shimmer 1.5s infinite;
}

/* 결과 슬라이드업 */
@keyframes slideUp {
    from {
        opacity: 0;
        transform: translateY(30px);
    }
    to {
        opacity: 1;
        transform: translateY(0);
    }
}

.animate-slideUp {
    animation: slideUp 0.6s ease-out;
}
</style>
