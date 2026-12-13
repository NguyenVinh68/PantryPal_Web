
import { useEffect, useState } from "react";
import api from "../services/api";

const initialForm = {
    name: "",
    food_type: "other",
    quantity: "",
    unit: "",
    expiry_date: "",
    storage_location: "",
    notes: "",
};

const foodTypes = [
    { value: "meat", label: "Thịt", icon: "🥩" },
    { value: "seafood", label: "Hải sản", icon: "🐟" },
    { value: "vegetable", label: "Rau củ", icon: "🥬" },
    { value: "fruit", label: "Trái cây", icon: "🍎" },
    { value: "dairy", label: "Sữa & trứng", icon: "🧀" },
    { value: "grain", label: "Ngũ cốc", icon: "🍚" },
    { value: "spice", label: "Gia vị", icon: "🧂" },
    { value: "other", label: "Khác", icon: "🧺" },
];

const getFoodIcon = (foodType) =>
    foodTypes.find((type) => type.value === foodType)?.icon || "🧺";

const getCatalogFoodType = (category) => {
    const value = String(category || "").trim().toLocaleLowerCase("vi");
    if (value.includes("thịt")) return "meat";
    if (value.includes("hải sản")) return "seafood";
    if (value.includes("rau")) return "vegetable";
    if (value.includes("trái cây") || value.includes("hoa quả")) return "fruit";
    if (value.includes("trứng") || value.includes("sữa")) return "dairy";
    if (value.includes("ngũ cốc")) return "grain";
    if (value.includes("gia vị")) return "spice";
    return "other";
};

function getDateOnly(value) {
    if (!value) return "";

    if (typeof value === "string") {
        return value.slice(0, 10);
    }

    if (value instanceof Date && !Number.isNaN(value.getTime())) {
        return value.toISOString().slice(0, 10);
    }

    return "";
}

function formatDate(value) {
    const date = getDateOnly(value);

    if (!date) return "";

    const [year, month, day] = date.split("-");

    return `${day}/${month}/${year}`;
}

function getExpiryStatus(value) {
    const expiryDate = getDateOnly(value);

    if (!expiryDate) {
        return {
            type: "unknown",
            label: "Chưa có hạn sử dụng",
        };
    }

    const today = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Ho_Chi_Minh",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).format(new Date());

    const expiryTime = Date.parse(`${expiryDate}T00:00:00Z`);
    const todayTime = Date.parse(`${today}T00:00:00Z`);

    const remainingDays = Math.round(
        (expiryTime - todayTime) / (1000 * 60 * 60 * 24)
    );

    if (remainingDays < 0) {
        return {
            type: "expired",
            label: "Đã hết hạn",
        };
    }

    if (remainingDays <= 7) {
        return {
            type: "warning",
            label: remainingDays === 0
                ? "Hết hạn hôm nay"
                : `Còn ${remainingDays} ngày`,
        };
    }

    return {
        type: "safe",
        label: "Còn hạn",
    };
}

function Inventory() {
    const [ingredients, setIngredients] = useState([]);
    const [catalog, setCatalog] = useState([]);
    const [form, setForm] = useState(initialForm);
    const [editingId, setEditingId] = useState(null);
    const [search, setSearch] = useState("");
    const [filterStatus, setFilterStatus] = useState("all");
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    const fetchData = async () => {
        try {
            setLoading(true);

            const [inventoryResponse, catalogResponse] = await Promise.all([
                api.get("/ingredients"),
                api.get("/ingredients/catalog"),
            ]);

            setIngredients(inventoryResponse.data.data || []);
            setCatalog(catalogResponse.data.data || []);
            setError("");
        } catch (err) {
            console.error(err);
            setError("Không thể tải dữ liệu kho thực phẩm.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleChange = (event) => {
        const { name, value } = event.target;

        if (name === "name") {
            const matchedIngredient = catalog.find(
                (item) => item.name.localeCompare(value.trim(), undefined, { sensitivity: "base" }) === 0
            );

            setForm((previous) => ({
                ...previous,
                name: value,
                unit: matchedIngredient?.default_unit || previous.unit,
                food_type: matchedIngredient
                    ? getCatalogFoodType(matchedIngredient.category)
                    : previous.food_type,
            }));
            return;
        }

        setForm((previous) => ({
            ...previous,
            [name]: value,
        }));
    };

    const resetForm = () => {
        setForm(initialForm);
        setEditingId(null);
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setMessage("");
        setError("");

        const payload = {
            name: form.name.trim(),
            food_type: form.food_type,
            quantity: Number(form.quantity),
            unit: form.unit.trim(),
            expiry_date: form.expiry_date || null,
            storage_location: form.storage_location.trim(),
            notes: form.notes.trim(),
        };

        try {
            if (editingId) {
                await api.put(`/ingredients/${editingId}`, payload);
                setMessage("Cập nhật nguyên liệu thành công.");
            } else {
                await api.post("/ingredients", payload);
                setMessage("Thêm nguyên liệu thành công.");
            }

            resetForm();
            await fetchData();
        } catch (err) {
            console.error(err);
            setError(
                err.response?.data?.message ||
                "Không thể lưu nguyên liệu. Vui lòng thử lại."
            );
        }
    };

    const handleEdit = (item) => {
        setEditingId(item.id);
        window.scrollTo({ top: 0, behavior: "smooth" });

        setForm({
            name: item.name || "",
            food_type: item.food_type || "other",
            quantity: String(item.quantity),
            unit: item.unit || "",
            expiry_date: getDateOnly(item.expiry_date),
            storage_location: item.storage_location || "",
            notes: item.notes || "",
        });

        setMessage("");
        setError("");
    };

    const handleDelete = async (id) => {
        const confirmed = window.confirm(
            "Bạn có chắc chắn muốn xóa nguyên liệu này khỏi kho?"
        );

        if (!confirmed) return;

        try {
            await api.delete(`/ingredients/${id}`);

            if (editingId === id) {
                resetForm();
            }

            setMessage("Xóa nguyên liệu thành công.");
            setError("");
            await fetchData();
        } catch (err) {
            console.error(err);
            setError("Không thể xóa nguyên liệu.");
        }
    };
    const filteredIngredients = ingredients.filter((item) => {
    const matchesSearch = (item.name || "")
        .toLocaleLowerCase("vi-VN")
        .includes(search.toLowerCase());

    const status = getExpiryStatus(item.expiry_date).type;

    const matchesStatus =
        filterStatus === "all" || status === filterStatus;

    return matchesSearch && matchesStatus;
});
const expiredCount = ingredients.filter(
    (item) => getExpiryStatus(item.expiry_date).type === "expired"
).length;

const warningCount = ingredients.filter(
    (item) => getExpiryStatus(item.expiry_date).type === "warning"
).length;

const safeCount = ingredients.filter(
    (item) => getExpiryStatus(item.expiry_date).type === "safe"
).length;
    return (
        <main className="page">
            <div className="page-header">
                <div>
                    <p className="eyebrow">PANTRYPAL <span className="eyebrow-divider">/</span> KHO BẾP</p>
                    <h1>Quản lý kho thực phẩm</h1>
                    <p className="subtitle">Theo dõi và quản lý nguyên liệu đang có trong kho.</p>
                </div>
            </div>

            {message && <div className="success-message" role="status">{message}</div>}
            {error && <div className="error-message" role="alert">{error}</div>}
            <section className="expiry-summary" aria-label="Tình trạng hạn sử dụng">
                <button type="button" className={`expiry-tile tile-danger ${filterStatus === "expired" ? "is-active" : ""}`} aria-pressed={filterStatus === "expired"} aria-label={`Lọc: Đã hết hạn (${loading ? "đang tải" : expiredCount} nguyên liệu)`} onClick={() => setFilterStatus(filterStatus === "expired" ? "all" : "expired")}>
                    <span className="expiry-tile-label">Đã hết hạn</span>
                    <strong>{loading ? "—" : expiredCount}</strong>
                    <span className="expiry-tile-note">nguyên liệu cần xử lý</span>
                </button>
                <button type="button" className={`expiry-tile tile-warning ${filterStatus === "warning" ? "is-active" : ""}`} aria-pressed={filterStatus === "warning"} aria-label={`Lọc: Sắp hết hạn (${loading ? "đang tải" : warningCount} nguyên liệu)`} onClick={() => setFilterStatus(filterStatus === "warning" ? "all" : "warning")}>
                    <span className="expiry-tile-label">Sắp hết hạn</span>
                    <strong>{loading ? "—" : warningCount}</strong>
                    <span className="expiry-tile-note">trong 7 ngày tới</span>
                </button>
                <button type="button" className={`expiry-tile tile-safe ${filterStatus === "safe" ? "is-active" : ""}`} aria-pressed={filterStatus === "safe"} aria-label={`Lọc: Còn hạn (${loading ? "đang tải" : safeCount} nguyên liệu)`} onClick={() => setFilterStatus(filterStatus === "safe" ? "all" : "safe")}>
                    <span className="expiry-tile-label">Còn hạn</span>
                    <strong>{loading ? "—" : safeCount}</strong>
                    <span className="expiry-tile-note">nguyên liệu an toàn</span>
                </button>
            </section>
            <section className="content-card">
                <div className="inventory-form-heading">
                    <div>
                        <p className="eyebrow">TÙY CHỈNH THEO CĂN BẾP CỦA BẠN</p>
                        <h2>{editingId ? "Cập nhật nguyên liệu" : "Thêm nguyên liệu"}</h2>
                        <p className="subtitle">Bạn tự chọn tên và đơn vị quen dùng; PantryPal chỉ kiểm tra thông tin hợp lệ.</p>
                    </div>
                    <span className="inventory-form-mark" aria-hidden="true">✳</span>
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label htmlFor="ingredient-name">Tên nguyên liệu</label>
                        <input
                            id="ingredient-name"
                            name="name"
                            type="text"
                            value={form.name}
                            onChange={handleChange}
                            placeholder="Ví dụ: Cá hồi, nấm đùi gà, sữa yến mạch..."
                            list="ingredient-suggestions"
                            minLength={2}
                            maxLength={100}
                            required
                        />
                        <datalist id="ingredient-suggestions">
                            {catalog.map((item) => (
                                <option key={item.id} value={item.name} />
                            ))}
                        </datalist>
                        <span className="field-hint">Gõ tên riêng hoặc chọn gợi ý. Tên do bạn nhập chỉ lưu trong kho của bạn.</span>
                    </div>

                    <div className="form-group">
                        <label htmlFor="ingredient-food-type">Loại thực phẩm</label>
                        <select
                            id="ingredient-food-type"
                            name="food_type"
                            value={form.food_type}
                            onChange={handleChange}
                        >
                            {foodTypes.map((type) => (
                                <option key={type.value} value={type.value}>
                                    {type.icon} {type.label}
                                </option>
                            ))}
                        </select>
                        <span className="field-hint">{getFoodIcon(form.food_type)} Loại này dùng để gắn icon trong công thức và kho.</span>
                    </div>

                    <div className="form-row">
                        <div className="form-group">
                            <label htmlFor="quantity">Số lượng</label>
                            <input
                                id="quantity"
                                name="quantity"
                                type="number"
                                min="0.01"
                                max="99999999.99"
                                step="0.01"
                                value={form.quantity}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="unit">Đơn vị</label>
                            <input
                                id="unit"
                                name="unit"
                                type="text"
                                value={form.unit}
                                onChange={handleChange}
                                placeholder="Ví dụ: kg, củ, quả"
                                maxLength={30}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="expiry_date">Hạn sử dụng</label>
                            <input
                                id="expiry_date"
                                name="expiry_date"
                                type="date"
                                value={form.expiry_date}
                                onChange={handleChange}
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="storage_location">Vị trí bảo quản</label>
                            <input
                                id="storage_location"
                                name="storage_location"
                                type="text"
                                value={form.storage_location}
                                onChange={handleChange}
                                placeholder="Ví dụ: Tủ lạnh, Ngăn rau"
                                maxLength={50}
                            />
                        </div>
                    </div>

                    <div className="form-group">
                        <label htmlFor="notes">Ghi chú</label>
                        <textarea
                            id="notes"
                            name="notes"
                            value={form.notes}
                            onChange={handleChange}
                            placeholder="Thông tin bổ sung..."
                            maxLength={2000}
                        />
                    </div>

                    <div className="form-actions">
                        <button type="submit" className="btn btn-primary">
                            {editingId ? "Lưu thay đổi" : "Thêm vào kho"}
                        </button>

                        {editingId && (
                            <button type="button" className="btn btn-secondary" onClick={resetForm}>
                                Hủy chỉnh sửa
                            </button>
                        )}
                    </div>
                </form>
            </section>

            <section className="content-card">
                <h2>Danh sách nguyên liệu</h2>

                <div className="toolbar-row">
                    <input
                        type="search"
                        placeholder="Tìm nguyên liệu..."
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                    />
                    <select
                        id="filterStatus"
                        value={filterStatus}
                        onChange={(event) => setFilterStatus(event.target.value)}
                    >
                        <option value="all">Tất cả nguyên liệu</option>
                        <option value="expired">Đã hết hạn</option>
                        <option value="warning">Sắp hết hạn (trong 7 ngày)</option>
                        <option value="safe">Còn hạn</option>
                        <option value="unknown">Chưa có hạn sử dụng</option>
                    </select>
                </div>

                {loading ? (
                    <p className="status-message">Đang tải dữ liệu...</p>
                ) : filteredIngredients.length === 0 ? (
                    <p className="status-message">Không tìm thấy nguyên liệu.</p>
                ) : (
                    <div className="table-container">
                        <table>
                            <thead>
                                <tr>
                                    <th>Thực phẩm</th>
                                    <th>Số lượng</th>
                                    <th>Hạn sử dụng</th>
                                    <th>Tình trạng</th>
                                    <th>Vị trí</th>
                                    <th>Thao tác</th>
                                </tr>
                            </thead>

                            <tbody>
                                {filteredIngredients.map((item) => (
                                    <tr key={item.id}>
                                        <td><div className="cell-food"><span className="food-icon" aria-hidden="true">{getFoodIcon(item.food_type)}</span><strong>{item.name}</strong></div></td>
                                        <td>{item.quantity} {item.unit}</td>
                                        <td>{formatDate(item.expiry_date) || "Chưa có"}</td>
                                        <td>
                                            <span className={`status-pill status-${getExpiryStatus(item.expiry_date).type}`}>
                                                {getExpiryStatus(item.expiry_date).label}
                                            </span>
                                        </td>
                                        <td>{item.storage_location || "Chưa có"}</td>
                                        <td>
                                            <div className="action-group">
                                                <button
                                                    type="button"
                                                    className="btn btn-secondary btn-sm"
                                                    onClick={() => handleEdit(item)}
                                                >
                                                    Sửa
                                                </button>

                                                <button
                                                    type="button"
                                                    className="btn btn-danger btn-sm"
                                                    onClick={() => handleDelete(item.id)}
                                                >
                                                    Xóa
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </main>
    );
}

export default Inventory;
