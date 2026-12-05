const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";
const DEFAULT_MODEL = "openai/gpt-oss-20b";

async function completeChat(messages, maxCompletionTokens = 900) {
    const apiKey = process.env.GROQ_API_KEY?.trim();

    if (!apiKey) {
        const error = new Error("AI chưa được cấu hình. Quản trị viên cần thêm GROQ_API_KEY.");
        error.statusCode = 503;
        error.code = "AI_NOT_CONFIGURED";
        throw error;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);

    try {
        const response = await fetch(GROQ_API_URL, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${apiKey}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                model: process.env.GROQ_MODEL?.trim() || DEFAULT_MODEL,
                messages,
                max_completion_tokens: maxCompletionTokens,
                temperature: 0.7
            }),
            signal: controller.signal
        });

        const result = await response.json().catch(() => ({}));

        if (!response.ok) {
            const error = new Error("Dịch vụ AI đang bận hoặc chưa được cấu hình đúng.");
            error.statusCode = response.status === 429 ? 429 : 502;
            error.code = response.status === 401 ? "AI_INVALID_KEY" : "AI_PROVIDER_ERROR";
            throw error;
        }

        const content = result.choices?.[0]?.message?.content;

        if (typeof content !== "string" || !content.trim()) {
            const error = new Error("AI chưa trả về nội dung. Vui lòng thử lại.");
            error.statusCode = 502;
            error.code = "AI_EMPTY_RESPONSE";
            throw error;
        }

        return content.trim();
    } catch (error) {
        if (error.name === "AbortError") {
            const timeoutError = new Error("AI phản hồi chậm. Vui lòng thử lại sau.");
            timeoutError.statusCode = 504;
            timeoutError.code = "AI_TIMEOUT";
            throw timeoutError;
        }

        throw error;
    } finally {
        clearTimeout(timeout);
    }
}

module.exports = {
    completeChat,
    isConfigured: () => Boolean(process.env.GROQ_API_KEY?.trim())
};
