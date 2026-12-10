import { useEffect, useRef, useState } from "react";
import api from "../services/api";
import Markdown from "../components/Markdown";
import { useAuth } from "../context/AuthContext";

const CHAT_HISTORY_LIMIT = 80;

const welcomeMessage = {
    id: "welcome",
    role: "assistant",
    content: "Chào bạn! Mình có thể giúp nghĩ món từ những gì đang có trong bếp. Bạn đang muốn ăn món gì hôm nay?"
};

function readChatHistory(storageKey) {
    try {
        const savedMessages = JSON.parse(window.localStorage.getItem(storageKey) || "[]");

        if (!Array.isArray(savedMessages)) return [];

        return savedMessages
            .filter((item) =>
                item &&
                (item.role === "user" || item.role === "assistant") &&
                typeof item.content === "string" &&
                item.content.trim()
            )
            .slice(-CHAT_HISTORY_LIMIT)
            .map((item, index) => ({
                id: typeof item.id === "string" ? item.id : `${item.role}-${index}`,
                role: item.role,
                content: item.content.slice(0, 12000)
            }));
    } catch {
        return [];
    }
}

function AIKitchen() {
    const { user } = useAuth();
    const chatStorageKey = user?.id ? `pantrypal_ai_chat_v1_${user.id}` : "";
    const [configured, setConfigured] = useState(false);
    const [inventory, setInventory] = useState([]);
    const [consent, setConsent] = useState(false);
    const [preferences, setPreferences] = useState("");
    const [suggestion, setSuggestion] = useState("");
    const [messages, setMessages] = useState([welcomeMessage]);
    const [loadedChatStorageKey, setLoadedChatStorageKey] = useState("");
    const [question, setQuestion] = useState("");
    const [suggestionLoading, setSuggestionLoading] = useState(false);
    const [chatLoading, setChatLoading] = useState(false);
    const [error, setError] = useState("");
    const chatEndRef = useRef(null);

    useEffect(() => {
        if (!chatStorageKey) {
            setMessages([welcomeMessage]);
            setLoadedChatStorageKey("");
            return;
        }

        setMessages([welcomeMessage, ...readChatHistory(chatStorageKey)]);
        setLoadedChatStorageKey(chatStorageKey);
    }, [chatStorageKey]);

    useEffect(() => {
        if (!chatStorageKey || loadedChatStorageKey !== chatStorageKey) return;

        try {
            const savedMessages = messages
                .filter((item) => item.id !== welcomeMessage.id)
                .slice(-CHAT_HISTORY_LIMIT);
            window.localStorage.setItem(chatStorageKey, JSON.stringify(savedMessages));
        } catch {
            // Keep the chat usable if browser storage is unavailable or full.
        }
    }, [chatStorageKey, loadedChatStorageKey, messages]);

    useEffect(() => {
        let isMounted = true;

        Promise.allSettled([
            api.get("/ai/status"),
            api.get("/ingredients")
        ]).then(([statusResult, inventoryResult]) => {
            if (!isMounted) return;

            if (statusResult.status === "fulfilled") {
                setConfigured(Boolean(statusResult.value.data.data?.configured));
            }

            if (inventoryResult.status === "fulfilled") {
                setInventory(inventoryResult.value.data.data || []);
            }
        });

        return () => {
            isMounted = false;
        };
    }, []);

    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }, [messages, chatLoading]);

    const canUseAI = configured && consent;

    const handleSuggestion = async (event) => {
        event.preventDefault();
        setError("");
        setSuggestionLoading(true);

        try {
            const response = await api.post("/ai/suggestions", {
                preferences: preferences.trim()
            });
            setSuggestion(response.data.data.answer);
        } catch (requestError) {
            setError(requestError.response?.data?.message || "Chưa thể tạo gợi ý lúc này.");
        } finally {
            setSuggestionLoading(false);
        }
    };

    const handleChat = async (event) => {
        event.preventDefault();
        const trimmedQuestion = question.trim();

        if (!trimmedQuestion || !canUseAI || chatLoading) return;

        setQuestion("");
        setError("");
        setChatLoading(true);
        const nextMessages = [
            ...messages,
            { id: `user-${Date.now()}`, role: "user", content: trimmedQuestion }
        ];
        setMessages(nextMessages);

        try {
            const history = nextMessages
                .filter((item) => item.id !== "welcome")
                .slice(-6)
                .map(({ role, content }) => ({ role, content }));
            const response = await api.post("/ai/chat", {
                message: trimmedQuestion,
                history: history.slice(0, -1)
            });

            setMessages((current) => [
                ...current,
                {
                    id: `assistant-${Date.now()}`,
                    role: "assistant",
                    content: response.data.data.answer
                }
            ]);
        } catch (requestError) {
            setError(requestError.response?.data?.message || "Chưa thể gửi câu hỏi lúc này.");
        } finally {
            setChatLoading(false);
        }
    };

    return (
        <main className="page ai-page">
            <header className="page-header">
                <div>
                    <p className="eyebrow">PANTRYPAL <span className="eyebrow-divider">/</span> BẾP THÔNG MINH</p>
                    <h1>Trợ lý bếp của bạn</h1>
                    <p className="subtitle">Gợi ý món hợp với nguyên liệu đang có, hoặc hỏi AI bất cứ điều gì về bữa ăn.</p>
                </div>
                <span className={`ai-status-pill ${configured ? "is-ready" : "is-offline"}`}>
                    <span /> {configured ? "Đã cấu hình Groq" : "Chưa cấu hình AI"}
                </span>
            </header>

            {!configured && (
                <div className="ai-setup-note" role="status">
                    <span aria-hidden="true">✦</span>
                    <div>
                        <strong>Trợ lý AI đang chờ thiết lập</strong>
                        <p>Quản trị viên cần cấu hình khóa Groq ở máy chủ để bật gợi ý món và trò chuyện.</p>
                    </div>
                </div>
            )}

            {error && <div className="error-message" role="alert">{error}</div>}

            <label className="ai-consent">
                <input
                    type="checkbox"
                    checked={consent}
                    onChange={(event) => setConsent(event.target.checked)}
                />
                <span>
                    Khi bật AI và gửi yêu cầu, tên, loại thực phẩm, số lượng, hạn dùng trong kho cùng câu hỏi sẽ được gửi đến Groq để xử lý.
                </span>
            </label>

            <div className="ai-page-grid">
                <section className="content-card ai-tool-card">
                    <div className="ai-card-heading">
                        <span className="ai-card-icon">🍲</span>
                        <div>
                            <p className="eyebrow">DỰA TRÊN KHO CỦA BẠN</p>
                            <h2>Hôm nay nấu gì?</h2>
                        </div>
                    </div>
                    <p className="ai-card-description">
                        AI sẽ xem những nguyên liệu bạn đang có và gợi ý ba món, kèm phần còn thiếu và cách nấu.
                    </p>
                    <div className="ai-inventory-preview">
                        <span className="ai-preview-label">NGUYÊN LIỆU TRONG KHO</span>
                        {inventory.length > 0 ? (
                            <div className="ai-ingredient-chips">
                                {inventory.slice(0, 8).map((item) => (
                                    <span className="ai-ingredient-chip" key={item.id}>
                                        {item.name} <small>{item.quantity} {item.unit}</small>
                                    </span>
                                ))}
                                {inventory.length > 8 && <span className="ai-more-chip">+{inventory.length - 8}</span>}
                            </div>
                        ) : (
                            <p className="ai-empty-pantry">Thêm nguyên liệu vào kho để nhận gợi ý sát hơn.</p>
                        )}
                    </div>
                    <form className="ai-suggestion-form" onSubmit={handleSuggestion}>
                        <label htmlFor="meal-preferences">Bạn thích món như thế nào? <span>(không bắt buộc)</span></label>
                        <input
                            id="meal-preferences"
                            type="text"
                            value={preferences}
                            onChange={(event) => setPreferences(event.target.value)}
                            maxLength={500}
                            placeholder="Ví dụ: món chay, ít cay, nấu trong 20 phút..."
                        />
                        <button type="submit" className="btn btn-primary" disabled={!canUseAI || !inventory.length || suggestionLoading}>
                            {suggestionLoading ? "Đang nghĩ món..." : "Gợi ý món cho tôi"}
                            {!suggestionLoading && <span aria-hidden="true">↗</span>}
                        </button>
                    </form>
                    {suggestion && <div className="ai-answer" aria-live="polite"><Markdown text={suggestion} /></div>}
                </section>

                <section className="content-card ai-chat-card">
                    <div className="ai-card-heading">
                        <span className="ai-card-icon ai-chat-icon">✧</span>
                        <div>
                            <p className="eyebrow">HỎI ĐÁP NHANH</p>
                            <h2>Trò chuyện với AI</h2>
                        </div>
                    </div>
                    <div className="ai-chat-window" aria-live="polite">
                        {messages.map((item) => (
                            <div className={`ai-message ${item.role}`} key={item.id}>
                                <span className="ai-message-avatar">{item.role === "assistant" ? "✦" : "Bạn"}</span>
                                <div className="ai-bubble">
                                    {item.role === "assistant"
                                        ? <Markdown text={item.content} />
                                        : <p>{item.content}</p>}
                                </div>
                            </div>
                        ))}
                        {chatLoading && <div className="ai-typing"><span /><span /><span /> PantryPal đang trả lời</div>}
                        <div ref={chatEndRef} />
                    </div>
                    <form className="ai-chat-form" onSubmit={handleChat}>
                        <label className="sr-only" htmlFor="ai-question">Câu hỏi cho trợ lý AI</label>
                        <textarea
                            id="ai-question"
                            value={question}
                            onChange={(event) => setQuestion(event.target.value)}
                            maxLength={1200}
                            rows={2}
                            placeholder="Hỏi về nguyên liệu hoặc bữa ăn..."
                            onKeyDown={(event) => {
                                if (
                                    event.key !== "Enter" ||
                                    event.shiftKey ||
                                    event.nativeEvent.isComposing
                                ) {
                                    return;
                                }

                                event.preventDefault();
                                if (canUseAI && !chatLoading && question.trim()) {
                                    event.currentTarget.form?.requestSubmit();
                                }
                            }}
                        />
                        <button type="submit" className="btn btn-primary" disabled={!canUseAI || chatLoading || !question.trim()} aria-label="Gửi câu hỏi">
                            ↑
                        </button>
                    </form>
                    <p className="ai-chat-footnote">Nhấn Enter để gửi, Shift+Enter để xuống dòng. AI có thể trả lời chưa chính xác; hãy kiểm tra hạn dùng và thông tin dị ứng trước khi nấu.</p>
                </section>
            </div>
        </main>
    );
}

export default AIKitchen;
