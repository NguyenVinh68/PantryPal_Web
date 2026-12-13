import { useCallback, useEffect, useState } from "react";
import api from "../services/api";
import { ChapterEyebrow } from "../components/Story";

function Friends() {
    const [overview, setOverview] = useState({ friends: [], incoming: [], outgoing: [] });
    const [recipes, setRecipes] = useState([]);
    const [search, setSearch] = useState("");
    const [results, setResults] = useState([]);
    const [selectedRecipe, setSelectedRecipe] = useState(null);
    const [loading, setLoading] = useState(true);
    const [searching, setSearching] = useState(false);
    const [busyId, setBusyId] = useState(null);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const [friendsResponse, recipeResponse] = await Promise.all([
                api.get("/friends"),
                api.get("/recipes/friends")
            ]);
            // Luôn đủ 3 mảng, kể cả khi API trả thiếu trường → không bao giờ đọc .length của undefined
            const data = friendsResponse.data.data || {};
            setOverview({
                friends: Array.isArray(data.friends) ? data.friends : [],
                incoming: Array.isArray(data.incoming) ? data.incoming : [],
                outgoing: Array.isArray(data.outgoing) ? data.outgoing : [],
            });
            setRecipes(recipeResponse.data.data || []);
            setError("");
        } catch (requestError) {
            setError(requestError.response?.data?.message || "Không thể tải dữ liệu bạn bè.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const searchUsers = async (event) => {
        event.preventDefault();
        if (search.trim().length < 2) {
            setResults([]);
            setError("Nhập ít nhất 2 ký tự tên hoặc email để tìm bạn.");
            return;
        }

        setSearching(true);
        setError("");
        try {
            const response = await api.get("/friends/search", { params: { q: search.trim() } });
            setResults(response.data.data || []);
        } catch (requestError) {
            setError(requestError.response?.data?.message || "Không thể tìm người dùng.");
        } finally {
            setSearching(false);
        }
    };

    const runFriendAction = async (userId, action, successMessage) => {
        setBusyId(userId);
        setError("");
        setMessage("");
        try {
            const response = await action();
            setMessage(response.data.message || successMessage);
            await fetchData();
            if (search.trim().length >= 2) {
                const searchResponse = await api.get("/friends/search", { params: { q: search.trim() } });
                setResults(searchResponse.data.data || []);
            }
        } catch (requestError) {
            setError(requestError.response?.data?.message || "Không thể cập nhật kết bạn.");
        } finally {
            setBusyId(null);
        }
    };

    const handleRecipeDetail = async (recipeId) => {
        try {
            setError("");
            const response = await api.get(`/recipes/${recipeId}`);
            setSelectedRecipe(response.data.data);
        } catch (requestError) {
            setError(requestError.response?.data?.message || "Không thể mở công thức này.");
        }
    };

    const markSaved = (recipeId) => {
        setRecipes((current) => current.map((recipe) =>
            recipe.id === recipeId ? { ...recipe, already_saved: true } : recipe
        ));
    };

    const saveRecipe = async (recipeId) => {
        try {
            setBusyId(recipeId);
            setError("");
            const response = await api.post(`/recipes/${recipeId}/save`, { force_duplicate: false });
            const savedTitle = response.data.data?.title;
            setMessage(`${response.data.message}${savedTitle ? ` (${savedTitle})` : ""}`);
            markSaved(recipeId);
        } catch (requestError) {
            if (requestError.response?.status === 409) {
                setMessage("Bạn đã lưu công thức này vào danh sách của mình rồi.");
                markSaved(recipeId);
            } else {
                setError(requestError.response?.data?.message || "Không thể lưu công thức.");
            }
        } finally {
            setBusyId(null);
        }
    };

    const renderSearchAction = (person) => {
        const isBusy = busyId === person.id;
        if (person.friendship_status === "friends") {
            return <span className="badge badge-approved">Đã kết bạn</span>;
        }
        if (person.friendship_status === "outgoing") {
            return (
                <button type="button" className="btn btn-secondary btn-sm" disabled={isBusy}
                    onClick={() => runFriendAction(person.id, () => api.delete(`/friends/${person.id}`), "Đã hủy lời mời.")}>
                    Đã gửi lời mời
                </button>
            );
        }
        if (person.friendship_status === "incoming") {
            return (
                <button type="button" className="btn btn-primary btn-sm" disabled={isBusy}
                    onClick={() => runFriendAction(person.id, () => api.post(`/friends/${person.id}/accept`), "Đã chấp nhận lời mời.")}>
                    Chấp nhận
                </button>
            );
        }
        return (
            <button type="button" className="btn btn-primary btn-sm" disabled={isBusy}
                onClick={() => runFriendAction(person.id, () => api.post(`/friends/${person.id}/requests`), "Đã gửi lời mời kết bạn.")}>
                {isBusy ? "Đang gửi..." : "Kết bạn"}
            </button>
        );
    };

    return (
        <main className="page">
            <header className="page-header">
                <div>
                    <ChapterEyebrow />
                    <h1>Bếp vui hơn khi có bạn</h1>
                    <p className="subtitle">Kết bạn để cùng chia sẻ công thức riêng tư trong nhóm của bạn.</p>
                </div>
                <span className="item-count">{overview.friends.length} bạn bè</span>
            </header>

            {message && <div className="success-message" role="status">{message}</div>}
            {error && <div className="error-message" role="alert">{error}</div>}

            <section className="content-card">
                <div className="section-heading">
                    <div>
                        <h2>Tìm bạn</h2>
                        <p className="subtitle">Tìm bằng tên hoặc email. Email không được hiển thị cho người khác.</p>
                    </div>
                </div>
                <form className="toolbar-row" onSubmit={searchUsers}>
                    <input type="search" value={search} onChange={(event) => setSearch(event.target.value)}
                        placeholder="Nhập tên hoặc email..." aria-label="Tìm người dùng" />
                    <button type="submit" className="btn btn-primary" disabled={searching}>
                        {searching ? "Đang tìm..." : "Tìm kiếm"}
                    </button>
                </form>
                {results.length > 0 && (
                    <div className="friend-list">
                        {results.map((person) => (
                            <div className="friend-row" key={person.id}>
                                <div className="profile-avatar">{person.full_name?.charAt(0)?.toUpperCase() || "U"}</div>
                                <strong>{person.full_name}</strong>
                                {renderSearchAction(person)}
                            </div>
                        ))}
                    </div>
                )}
                {!searching && search.trim().length >= 2 && results.length === 0 && (
                    <p className="status-message">Không tìm thấy tài khoản phù hợp.</p>
                )}
            </section>

            <div className="ai-page-grid">
                <section className="content-card">
                    <h2>Lời mời đang chờ</h2>
                    {overview.incoming.length === 0 && overview.outgoing.length === 0 ? (
                        <p className="status-message">Bạn không có lời mời nào đang chờ.</p>
                    ) : (
                        <div className="friend-list">
                            {overview.incoming.map((person) => (
                                <div className="friend-row" key={`in-${person.id}`}>
                                    <strong>{person.full_name}</strong>
                                    <button type="button" className="btn btn-primary btn-sm" disabled={busyId === person.id}
                                        onClick={() => runFriendAction(person.id, () => api.post(`/friends/${person.id}/accept`), "Đã chấp nhận lời mời.")}>
                                        Chấp nhận
                                    </button>
                                    <button type="button" className="btn btn-secondary btn-sm" disabled={busyId === person.id}
                                        onClick={() => runFriendAction(person.id, () => api.post(`/friends/${person.id}/reject`), "Đã từ chối lời mời.")}>
                                        Từ chối
                                    </button>
                                </div>
                            ))}
                            {overview.outgoing.map((person) => (
                                <div className="friend-row" key={`out-${person.id}`}>
                                    <strong>{person.full_name}</strong>
                                    <span className="meta-note">Đang chờ phản hồi</span>
                                    <button type="button" className="btn btn-secondary btn-sm" disabled={busyId === person.id}
                                        onClick={() => runFriendAction(person.id, () => api.delete(`/friends/${person.id}`), "Đã hủy lời mời.")}>
                                        Hủy lời mời
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                <section className="content-card">
                    <h2>Bạn bè của tôi</h2>
                    {overview.friends.length === 0 ? (
                        <p className="status-message">Kết bạn để bắt đầu chia sẻ công thức.</p>
                    ) : (
                        <div className="friend-list">
                            {overview.friends.map((person) => (
                                <div className="friend-row" key={person.id}>
                                    <div className="profile-avatar">{person.full_name?.charAt(0)?.toUpperCase() || "U"}</div>
                                    <strong>{person.full_name}</strong>
                                    <button type="button" className="btn btn-secondary btn-sm" disabled={busyId === person.id}
                                        onClick={() => window.confirm(`Hủy kết bạn với ${person.full_name}?`) && runFriendAction(person.id, () => api.delete(`/friends/${person.id}`), "Đã hủy kết bạn.")}>
                                        Hủy kết bạn
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            </div>

            {selectedRecipe && (
                <section className="content-card">
                    <div className="section-heading">
                        <div><h2>{selectedRecipe.title}</h2><p className="subtitle">Chia sẻ bởi {selectedRecipe.author_name}</p></div>
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setSelectedRecipe(null)}>Đóng</button>
                    </div>
                    {selectedRecipe.description && <p>{selectedRecipe.description}</p>}
                    <p>Chuẩn bị {selectedRecipe.prep_time_minutes} phút · Nấu {selectedRecipe.cook_time_minutes} phút · {selectedRecipe.servings} khẩu phần</p>
                    <h3>Nguyên liệu</h3>
                    <ul>{selectedRecipe.ingredients?.map((item) => <li key={item.id}>{item.name} · {item.quantity ?? "Theo khẩu vị"} {item.unit || ""}</li>)}</ul>
                    <h3>Cách làm</h3>
                    <p style={{ whiteSpace: "pre-line" }}>{selectedRecipe.instructions}</p>
                </section>
            )}

            <section className="content-card">
                <div className="section-heading">
                    <div><h2>Công thức bạn bè chia sẻ</h2><p className="subtitle">Chỉ bạn bè đã được chấp nhận mới xem được công thức này.</p></div>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={fetchData} disabled={loading}>{loading ? "Đang tải..." : "Làm mới"}</button>
                </div>
                {loading ? <p className="status-message">Đang tải công thức...</p> : recipes.length === 0 ? (
                    <p className="status-message">Chưa có công thức được chia sẻ. Hãy kết bạn rồi chia sẻ món từ trang Công thức của tôi.</p>
                ) : (
                    <div className="recipe-grid">
                        {recipes.map((recipe) => (
                            <article className="recipe-card" key={recipe.id}>
                                <div className="recipe-card-header"><h3>{recipe.title}</h3><span className="badge badge-approved">{recipe.author_name}</span></div>
                                {recipe.description && <p className="subtitle">{recipe.description}</p>}
                                <p className="meta-note">{(recipe.prep_time_minutes || 0) + (recipe.cook_time_minutes || 0)} phút · {recipe.servings} khẩu phần · {recipe.ingredient_count} nguyên liệu</p>
                                <div className="chip-list">{recipe.ingredients?.slice(0, 6).map((item) => <span className="chip" key={`${recipe.id}-${item.ingredient_id}-${item.name}`}>{item.name}</span>)}</div>
                                <div className="action-group" style={{ marginTop: "auto", paddingTop: 12 }}>
                                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleRecipeDetail(recipe.id)}>Xem công thức</button>
                                    <button type="button" className="btn btn-primary btn-sm" disabled={busyId === recipe.id || recipe.already_saved} onClick={() => saveRecipe(recipe.id)}>
                                        {recipe.already_saved ? "Đã lưu" : busyId === recipe.id ? "Đang lưu..." : "Lưu bản sao"}
                                    </button>
                                </div>
                            </article>
                        ))}
                    </div>
                )}
            </section>
        </main>
    );
}

export default Friends;
