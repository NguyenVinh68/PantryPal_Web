import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import { ChapterEyebrow } from "../components/Story";

const emptyIngredient = {
    user_ingredient_id: "",
    quantity: "",
    unit: "",
    notes: "",
    is_optional: false,
};

const foodIcons = {
    meat: "🥩", seafood: "🐟", vegetable: "🥬", fruit: "🍎",
    dairy: "🧀", grain: "🍚", spice: "🧂", other: "🧺",
};

const getFoodIcon = (foodType) => foodIcons[foodType] || foodIcons.other;

const emptyForm = {
    title: "",
    description: "",
    instructions: "",
    prep_time_minutes: 0,
    cook_time_minutes: 0,
    servings: 1,
    ingredients: [{ ...emptyIngredient }],
};

const shareStatusMeta = {
    private: { label: "Riêng tư", className: "badge badge-private" },
    friends: { label: "Đã chia sẻ với bạn bè", className: "badge badge-approved" },
};

function Recipes() {
    const [recipes, setRecipes] = useState([]);
    const [pantryIngredients, setPantryIngredients] = useState([]);
    const [suggestions, setSuggestions] = useState([]);
    const [suggestionFilter, setSuggestionFilter] = useState("all");
    const [form, setForm] = useState(emptyForm);
    const [editingId, setEditingId] = useState(null);
    const [selectedRecipe, setSelectedRecipe] = useState(null);
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [loading, setLoading] = useState(true);
    const [actionId, setActionId] = useState(null);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    const fetchData = async () => {
        try {
            setLoading(true);

            const [
                recipeResult,
                pantryResult,
                suggestionResult
            ] = await Promise.allSettled([
                api.get("/recipes"),
                api.get("/ingredients"),
                api.get("/recipes/suggestions"),
            ]);

            if (recipeResult.status === "rejected") throw recipeResult.reason;
            if (pantryResult.status === "rejected") throw pantryResult.reason;

            setRecipes(recipeResult.value.data.data || []);
            setPantryIngredients(pantryResult.value.data.data || []);
            setSuggestions(
                suggestionResult.status === "fulfilled"
                    ? suggestionResult.value.data.data || []
                    : []
            );
            setError(
                suggestionResult.status === "rejected"
                    ? "Chưa thể tải gợi ý món ăn; danh sách kho và công thức vẫn dùng được."
                    : ""
            );
        } catch (err) {
            console.error(err);
            setError("Không thể tải dữ liệu công thức hoặc gợi ý món ăn.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const resetForm = () => {
        setForm({
            ...emptyForm,
            ingredients: [{ ...emptyIngredient }],
        });
        setEditingId(null);
    };

    const handleFormChange = (event) => {
        const { name, value } = event.target;

        setForm((previous) => ({
            ...previous,
            [name]: value,
        }));
    };

    const handleIngredientChange = (index, field, value) => {
        setForm((previous) => {
            const updated = [...previous.ingredients];

            updated[index] = {
                ...updated[index],
                [field]: value,
            };

            if (field === "user_ingredient_id") {
                const selected = pantryIngredients.find(
                    (item) => String(item.id) === value
                );
                updated[index].unit = selected?.unit || "";
            }

            return {
                ...previous,
                ingredients: updated,
            };
        });
    };

    const addIngredient = () => {
        setForm((previous) => ({
            ...previous,
            ingredients: [
                ...previous.ingredients,
                { ...emptyIngredient },
            ],
        }));
    };

    const removeIngredient = (index) => {
        setForm((previous) => ({
            ...previous,
            ingredients: previous.ingredients.filter(
                (_, i) => i !== index
            ),
        }));
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setMessage("");
        setError("");

        const payload = {
            title: form.title.trim(),
            description: form.description.trim(),
            instructions: form.instructions.trim(),
            prep_time_minutes: Number(form.prep_time_minutes),
            cook_time_minutes: Number(form.cook_time_minutes),
            servings: Number(form.servings),
            ingredients: form.ingredients.map((item) => ({
                user_ingredient_id: Number(item.user_ingredient_id),
                quantity:
                    item.quantity === "" ? null : Number(item.quantity),
                unit: item.unit.trim(),
                notes: item.notes.trim(),
                is_optional: item.is_optional,
            })),
        };

        try {
            if (editingId) {
                await api.put(`/recipes/${editingId}`, payload);
                setMessage("Cập nhật công thức thành công.");
            } else {
                await api.post("/recipes", payload);
                setMessage("Thêm công thức cá nhân thành công.");
            }

            resetForm();
            setSelectedRecipe(null);
            await fetchData();
        } catch (err) {
            console.error(err);
            setError(
                err.response?.data?.message ||
                "Không thể lưu công thức."
            );
        }
    };

    const handleEdit = async (id) => {
        try {
            const response = await api.get(`/recipes/${id}`);
            const recipe = response.data.data;

            setEditingId(id);
            setSelectedRecipe(null);
            window.scrollTo({ top: 0, behavior: "smooth" });

            setForm({
                title: recipe.title || "",
                description: recipe.description || "",
                instructions: recipe.instructions || "",
                prep_time_minutes: recipe.prep_time_minutes ?? 0,
                cook_time_minutes: recipe.cook_time_minutes ?? 0,
                servings: recipe.servings ?? 1,
                ingredients: recipe.ingredients.length
                    ? recipe.ingredients.map((item) => {
                        const pantryMatch = pantryIngredients.find(
                            (pantryItem) => String(pantryItem.id) === String(item.user_ingredient_id)
                        ) || pantryIngredients.find(
                            (pantryItem) => item.ingredient_id !== null && pantryItem.ingredient_id === item.ingredient_id
                        ) || pantryIngredients.find(
                            (pantryItem) => pantryItem.name.trim().toLocaleLowerCase("vi") === String(item.name || "").trim().toLocaleLowerCase("vi")
                        );
                        return {
                            user_ingredient_id: pantryMatch ? String(pantryMatch.id) : "",
                            quantity: item.quantity ?? "",
                            unit: item.unit || "",
                            notes: item.notes || "",
                            is_optional: Boolean(item.is_optional),
                        };
                    })
                    : [{ ...emptyIngredient }],
            });

            setMessage("");
            setError("");
            window.scrollTo({ top: 0, behavior: "smooth" });
        } catch (err) {
            console.error(err);
            setError(
                err.response?.data?.message ||
                "Không thể tải công thức cần chỉnh sửa."
            );
        }
    };

    const handleDetail = async (id) => {
        try {
            const response = await api.get(`/recipes/${id}`);
            setSelectedRecipe(response.data.data);
            setError("");
            requestAnimationFrame(() => {
                document.getElementById("recipe-detail")?.scrollIntoView({ behavior: "smooth", block: "start" });
            });
        } catch (err) {
            console.error(err);
            setError(
                err.response?.data?.message ||
                "Không thể tải chi tiết công thức."
            );
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Bạn có chắc chắn muốn xóa công thức này?")) {
            return;
        }

        try {
            await api.delete(`/recipes/${id}`);

            if (editingId === id) {
                resetForm();
            }

            if (selectedRecipe?.id === id) {
                setSelectedRecipe(null);
            }

            setMessage("Xóa công thức thành công.");
            setError("");
            await fetchData();
        } catch (err) {
            console.error(err);
            setMessage("");
            setError(
                err.response?.data?.message ||
                "Không thể xóa công thức. Vui lòng thử lại."
            );
        }
    };

    const handleShare = async (recipe) => {
        const confirmMsg = `Chia sẻ công thức "${recipe.title}" với những người đã kết bạn với bạn?`;

        if (!window.confirm(confirmMsg)) {
            return;
        }

        try {
            setActionId(recipe.id);
            setMessage("");
            setError("");
            const response = await api.post(`/recipes/${recipe.id}/share`);
            setMessage(response.data.message || "Đã gửi yêu cầu chia sẻ công thức.");
            await fetchData();
            if (selectedRecipe?.id === recipe.id) {
                await handleDetail(recipe.id);
            }
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Không thể gửi yêu cầu chia sẻ công thức."
            );
        } finally {
            setActionId(null);
        }
    };

    const handleWithdraw = async (recipe) => {
        const confirmMsg = `Ngừng chia sẻ "${recipe.title}" với bạn bè và chuyển về riêng tư?`;

        if (!window.confirm(confirmMsg)) {
            return;
        }

        try {
            setActionId(recipe.id);
            setMessage("");
            setError("");
            const response = await api.post(`/recipes/${recipe.id}/withdraw`);
            setMessage(response.data.message || "Đã đưa công thức về chế độ riêng tư.");
            await fetchData();
            if (selectedRecipe?.id === recipe.id) {
                await handleDetail(recipe.id);
            }
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Không thể thu hồi chia sẻ công thức."
            );
        } finally {
            setActionId(null);
        }
    };

    const filteredSuggestions = suggestions.filter((recipe) => {
        if (suggestionFilter === "available") {
            return recipe.status === "available";
        }
        if (suggestionFilter === "partial") {
            return recipe.status === "partial";
        }
        if (suggestionFilter === "unavailable") {
            return recipe.status === "unavailable";
        }
        return true;
    });

    const filteredRecipes = recipes.filter((recipe) => {
        const matchesSearch = recipe.title
            ?.toLowerCase()
            .includes(search.toLowerCase().trim());
        const matchesStatus =
            statusFilter === "all" || recipe.share_status === statusFilter;
        return matchesSearch && matchesStatus;
    });

    return (
        <main className="page">
            <div className="page-header">
                <div>
                    <ChapterEyebrow />
                    <h1>Công thức của tôi</h1>
                    <p className="subtitle">
                        Quản lý công thức cá nhân và chọn món nào bạn muốn chia sẻ với bạn bè.
                    </p>
                </div>

                <Link to="/friends" className="btn btn-secondary">
                    Mở bạn bè
                </Link>
            </div>

            {message && <div className="success-message" role="status">{message}</div>}
            {error && <div className="error-message" role="alert">{error}</div>}

            <section className="content-card">
                <h2>{editingId ? "Cập nhật công thức" : "Thêm công thức cá nhân mới"}</h2>

                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label>Tên món ăn</label>
                        <input
                            type="text"
                            name="title"
                            value={form.title}
                            onChange={handleFormChange}
                            placeholder="Ví dụ: Bò xào cà rốt"
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label>Mô tả</label>
                        <textarea
                            name="description"
                            value={form.description}
                            onChange={handleFormChange}
                            placeholder="Mô tả ngắn về món ăn..."
                        />
                    </div>

                    <div className="form-group">
                        <label>Hướng dẫn nấu</label>
                        <textarea
                            name="instructions"
                            value={form.instructions}
                            onChange={handleFormChange}
                            placeholder="Các bước chế biến chi tiết..."
                            rows={4}
                            required
                        />
                    </div>

                    <div className="form-row">
                        <div className="form-group">
                            <label>Thời gian chuẩn bị (phút)</label>
                            <input
                                type="number"
                                name="prep_time_minutes"
                                min="0"
                                value={form.prep_time_minutes}
                                onChange={handleFormChange}
                            />
                        </div>

                        <div className="form-group">
                            <label>Thời gian nấu (phút)</label>
                            <input
                                type="number"
                                name="cook_time_minutes"
                                min="0"
                                value={form.cook_time_minutes}
                                onChange={handleFormChange}
                            />
                        </div>

                        <div className="form-group">
                            <label>Khẩu phần</label>
                            <input
                                type="number"
                                name="servings"
                                min="1"
                                value={form.servings}
                                onChange={handleFormChange}
                                required
                            />
                        </div>
                    </div>

                    <h3>Nguyên liệu</h3>

                    {form.ingredients.map((item, index) => (
                        <div className="nested-card" key={index}>
                            <div className="form-row">
                                <div className="form-group">
                                    <label>Nguyên liệu trong kho</label>
                                    <select
                                        value={item.user_ingredient_id}
                                        onChange={(event) =>
                                            handleIngredientChange(
                                                index,
                                                "user_ingredient_id",
                                                event.target.value
                                            )
                                        }
                                        required
                                    >
                                        <option value="">-- Chọn từ kho thực phẩm --</option>
                                        {pantryIngredients.map((ingredient) => (
                                            <option key={ingredient.id} value={ingredient.id}>
                                                {getFoodIcon(ingredient.food_type)} {ingredient.name} · còn {ingredient.quantity} {ingredient.unit}
                                            </option>
                                        ))}
                                    </select>
                                    <span className="ingredient-type-hint">
                                        {item.user_ingredient_id
                                            ? `${getFoodIcon(pantryIngredients.find((ingredient) => String(ingredient.id) === item.user_ingredient_id)?.food_type)} Loại thực phẩm lấy từ kho`
                                            : pantryIngredients.length === 0
                                                ? "Hãy thêm nguyên liệu vào kho trước khi tạo công thức."
                                                : "Chỉ chọn nguyên liệu đang có trong kho."}
                                    </span>
                                </div>

                                <div className="form-group">
                                    <label>Số lượng</label>
                                    <input
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        value={item.quantity}
                                        placeholder="Để trống nếu không yêu cầu"
                                        onChange={(event) =>
                                            handleIngredientChange(
                                                index,
                                                "quantity",
                                                event.target.value
                                            )
                                        }
                                    />
                                </div>

                                <div className="form-group">
                                    <label>Đơn vị</label>
                                    <input
                                        type="text"
                                        value={item.unit}
                                        onChange={(event) =>
                                            handleIngredientChange(
                                                index,
                                                "unit",
                                                event.target.value
                                            )
                                        }
                                    />
                                </div>
                            </div>

                            <div className="form-row">
                                <div className="form-group">
                                    <label>Ghi chú</label>
                                    <input
                                        type="text"
                                        value={item.notes}
                                        onChange={(event) =>
                                            handleIngredientChange(
                                                index,
                                                "notes",
                                                event.target.value
                                            )
                                        }
                                    />
                                </div>

                                <div className="form-group checkbox-group">
                                    <label className="checkbox-label">
                                        <input
                                            type="checkbox"
                                            checked={item.is_optional}
                                            onChange={(event) =>
                                                handleIngredientChange(
                                                    index,
                                                    "is_optional",
                                                    event.target.checked
                                                )
                                            }
                                        />
                                        Nguyên liệu tùy chọn
                                    </label>
                                </div>
                            </div>

                            {form.ingredients.length > 1 && (
                                <button
                                    type="button"
                                    className="btn btn-danger btn-sm"
                                    onClick={() => removeIngredient(index)}
                                >
                                    Xóa nguyên liệu
                                </button>
                            )}
                        </div>
                    ))}

                    <div className="form-actions">
                        <button type="button" className="btn btn-secondary" onClick={addIngredient}>
                            + Thêm nguyên liệu
                        </button>

                        <button type="submit" className="btn btn-primary">
                            {editingId ? "Lưu thay đổi" : "Thêm công thức"}
                        </button>

                        <button type="button" className="btn btn-secondary" onClick={resetForm}>
                            Hủy
                        </button>
                    </div>
                </form>
            </section>

            <section className="content-card">
                <div className="section-heading">
                    <div>
                        <h2>Danh sách công thức cá nhân</h2>
                        <p className="subtitle">Mặc định công thức mới ở chế độ riêng tư.</p>
                    </div>
                    <span className="item-count">{filteredRecipes.length} công thức</span>
                </div>

                <div className="toolbar-row">
                    <input
                        type="search"
                        placeholder="Tìm kiếm món ăn..."
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                    />

                    <select
                        value={statusFilter}
                        onChange={(event) => setStatusFilter(event.target.value)}
                    >
                        <option value="all">Tất cả trạng thái</option>
                        <option value="private">Riêng tư</option>
                        <option value="friends">Chia sẻ với bạn bè</option>
                    </select>
                </div>

                {loading ? (
                    <p className="status-message">Đang tải dữ liệu...</p>
                ) : filteredRecipes.length === 0 ? (
                    <p className="status-message">Chưa có công thức phù hợp.</p>
                ) : (
                    <div className="table-container">
                        <table>
                            <thead>
                                <tr>
                                    <th>Tên món</th>
                                    <th>Trạng thái chia sẻ</th>
                                    <th>Nguyên liệu</th>
                                    <th>Thời gian</th>
                                    <th>Khẩu phần</th>
                                    <th>Thao tác</th>
                                </tr>
                            </thead>

                            <tbody>
                                {filteredRecipes.map((recipe) => {
                                    const badge = shareStatusMeta[recipe.share_status] || shareStatusMeta.private;
                                    const isCopy = Boolean(recipe.source_recipe_id || recipe.source_recipe_title);

                                    return (
                                        <tr key={recipe.id}>
                                            <td>
                                                <strong>{recipe.title}</strong>
                                                {isCopy && (
                                                    <div className="meta-note">
                                                        <span className="badge badge-copy">Bản sao</span>{" "}
                                                        từ &ldquo;{recipe.source_recipe_title}&rdquo;
                                                        {recipe.source_author_name ? ` (${recipe.source_author_name})` : ""}
                                                    </div>
                                                )}
                                            </td>
                                            <td>
                                                <span className={badge.className}>{badge.label}</span>
                                            </td>
                                            <td>{recipe.ingredient_count}</td>
                                            <td>
                                                {(recipe.prep_time_minutes || 0) +
                                                    (recipe.cook_time_minutes || 0)} phút
                                            </td>
                                            <td>{recipe.servings}</td>
                                            <td>
                                                <div className="action-group">
                                                    <button
                                                        type="button"
                                                        className="btn btn-secondary btn-sm"
                                                        onClick={() => handleDetail(recipe.id)}
                                                    >
                                                        Chi tiết
                                                    </button>

                                                    <button
                                                        type="button"
                                                        className="btn btn-secondary btn-sm"
                                                        onClick={() => handleEdit(recipe.id)}
                                                    >
                                                        Sửa
                                                    </button>

                                                    {recipe.share_status === "private" && (
                                                        <button
                                                            type="button"
                                                            className="btn btn-primary btn-sm"
                                                            disabled={actionId === recipe.id}
                                                            onClick={() => handleShare(recipe)}
                                                        >
                                                            Chia sẻ với bạn bè
                                                        </button>
                                                    )}

                                                    {recipe.share_status === "friends" && (
                                                        <button
                                                            type="button"
                                                            className="btn btn-warning btn-sm"
                                                            disabled={actionId === recipe.id}
                                                            onClick={() => handleWithdraw(recipe)}
                                                        >
                                                            Ngừng chia sẻ
                                                        </button>
                                                    )}

                                                    <button
                                                        type="button"
                                                        className="btn btn-danger btn-sm"
                                                        onClick={() => handleDelete(recipe.id)}
                                                    >
                                                        Xóa
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>

            {selectedRecipe && (
                <section className="content-card" id="recipe-detail">
                    <div className="section-heading">
                        <div>
                            <h2>Chi tiết: {selectedRecipe.title}</h2>
                            <span className={(shareStatusMeta[selectedRecipe.share_status] || shareStatusMeta.private).className}>
                                {(shareStatusMeta[selectedRecipe.share_status] || shareStatusMeta.private).label}
                            </span>
                        </div>
                        <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => setSelectedRecipe(null)}
                        >
                            Đóng chi tiết
                        </button>
                    </div>

                    {selectedRecipe.source_recipe_title && (
                        <div className="info-box">
                            Bản sao độc lập từ công thức bạn bè chia sẻ <strong>{selectedRecipe.source_recipe_title}</strong>
                            {selectedRecipe.source_author_name ? ` của ${selectedRecipe.source_author_name}` : ""}.
                            Mọi chỉnh sửa trên bản sao này sẽ không ảnh hưởng công thức gốc.
                        </div>
                    )}


                    <p>{selectedRecipe.description}</p>
                    <p>
                        Chuẩn bị: {selectedRecipe.prep_time_minutes} phút · Nấu: {selectedRecipe.cook_time_minutes} phút · Khẩu phần: {selectedRecipe.servings}
                    </p>

                    <h3>Nguyên liệu</h3>
                    <ul>
                        {selectedRecipe.ingredients.map((item) => (
                            <li key={item.id}>
                                <span className="food-icon" aria-hidden="true">{getFoodIcon(item.food_type)}</span>{" "}
                                {item.name}:{" "}
                                {item.quantity === null || item.quantity === undefined
                                    ? "Không yêu cầu số lượng"
                                    : `${Number(item.quantity).toFixed(2)} ${item.unit || ""}`}
                                {item.is_optional ? " (Tùy chọn)" : ""}
                                {item.notes ? ` - ${item.notes}` : ""}
                            </li>
                        ))}
                    </ul>

                    <h3>Hướng dẫn</h3>
                    <p style={{ whiteSpace: "pre-line" }}>{selectedRecipe.instructions}</p>

                </section>
            )}

            <section className="content-card">
                <div className="section-heading">
                    <div>
                        <h2>Gợi ý món ăn theo nguyên liệu trong kho</h2>
                        <p className="subtitle">
                            Tìm món ăn phù hợp từ công thức cá nhân và công thức bạn bè chia sẻ.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={fetchData}
                        disabled={loading}
                    >
                        {loading ? "Đang cập nhật..." : "Làm mới gợi ý"}
                    </button>
                </div>

                <div className="toolbar-row">
                    <label htmlFor="suggestionFilter">Lọc món ăn:</label>

                    <select
                        id="suggestionFilter"
                        value={suggestionFilter}
                        onChange={(event) => setSuggestionFilter(event.target.value)}
                    >
                        <option value="all">Tất cả món ăn</option>
                        <option value="available">Có thể nấu ngay</option>
                        <option value="partial">Thiếu một số nguyên liệu</option>
                        <option value="unavailable">Chưa có nguyên liệu phù hợp</option>
                    </select>
                </div>

                {loading ? (
                    <p className="status-message">Đang tải gợi ý...</p>
                ) : filteredSuggestions.length === 0 ? (
                    <p className="status-message">Không có món ăn phù hợp với bộ lọc.</p>
                ) : (
                    <div className="recipe-grid">
                        {filteredSuggestions.map((recipe) => (
                            <article className="recipe-card" key={recipe.id}>
                                <div className="recipe-card-header">
                                    <h3>{recipe.title}</h3>
                                    <span className={`badge ${recipe.is_owner ? "badge-private" : "badge-approved"}`}>
                                        {recipe.is_owner ? "Của tôi" : `Bạn bè · ${recipe.author_name}`}
                                    </span>
                                </div>

                                <p className="subtitle">{recipe.description}</p>

                                <p>
                                    <strong>Mức độ đáp ứng: {recipe.match_percentage}%</strong> ·{" "}
                                    {(recipe.prep_time_minutes || 0) + (recipe.cook_time_minutes || 0)} phút
                                </p>

                                <p>
                                    Trạng thái:{" "}
                                    {recipe.status === "available"
                                        ? "Có thể nấu ngay"
                                        : recipe.status === "partial"
                                            ? "Thiếu một số nguyên liệu"
                                            : recipe.status === "unavailable"
                                                ? "Chưa có nguyên liệu phù hợp"
                                                : "Chưa khai báo nguyên liệu"}
                                </p>

                                {recipe.available_ingredients.length > 0 && (
                                    <>
                                        <h4>Nguyên liệu đã có</h4>
                                        <ul>
                                            {recipe.available_ingredients.map((item, index) => (
                                                <li key={`${item.ingredient_id}-${index}`}>
                                                    <span className="food-icon" aria-hidden="true">{getFoodIcon(item.food_type)}</span>{" "}
                                                    {item.ingredient_name} -{" "}
                                                    {item.required_quantity === null || item.required_quantity === undefined
                                                        ? "Đã có (không yêu cầu số lượng)"
                                                        : `${Number(item.required_quantity).toFixed(2)} ${item.required_unit || ""}`}
                                                </li>
                                            ))}
                                        </ul>
                                    </>
                                )}

                                {recipe.missing_ingredients.length > 0 && (
                                    <>
                                        <h4>Nguyên liệu còn thiếu</h4>
                                        <ul>
                                            {recipe.missing_ingredients.map((item, index) => (
                                                <li key={`${item.ingredient_id}-${index}`}>
                                                    <span className="food-icon" aria-hidden="true">{getFoodIcon(item.food_type)}</span>{" "}
                                                    {item.ingredient_name} -{" "}
                                                    {item.missing_quantity === null || item.missing_quantity === undefined
                                                        ? "Chưa có trong kho (không yêu cầu số lượng)"
                                                        : `Cần bổ sung: ${Number(item.missing_quantity).toFixed(2)} ${item.missing_unit || ""}`}
                                                </li>
                                            ))}
                                        </ul>
                                    </>
                                )}

                                {recipe.optional_ingredients.length > 0 && (
                                    <>
                                        <h4>Nguyên liệu tùy chọn</h4>
                                        <ul>
                                            {recipe.optional_ingredients.map((item, index) => (
                                                <li key={`${item.ingredient_id}-${index}`}>
                                                    <span className="food-icon" aria-hidden="true">{getFoodIcon(item.food_type)}</span>{" "}
                                                    {item.ingredient_name}
                                                </li>
                                            ))}
                                        </ul>
                                    </>
                                )}

                                <button
                                    type="button"
                                    className="btn btn-secondary btn-sm"
                                    onClick={() => handleDetail(recipe.id)}
                                >
                                    Xem hướng dẫn nấu
                                </button>
                            </article>
                        ))}
                    </div>
                )}
            </section>
        </main>
    );
}

export default Recipes;
