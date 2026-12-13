
import { useEffect, useState } from "react";
import api from "../services/api";

const mealTypes = [
    { value: "breakfast", label: "Bữa sáng" },
    { value: "lunch", label: "Bữa trưa" },
    { value: "dinner", label: "Bữa tối" },
    { value: "snack", label: "Bữa phụ" },
];

// Chuyển ngày từ API về định dạng YYYY-MM-DD theo giờ Việt Nam
// Hiển thị dd/mm/yyyy cho người dùng (formatDate giữ YYYY-MM-DD cho ô nhập ngày)
function formatDisplayDate(value) {
    const date = formatDate(value);
    if (!date) return "";
    const [year, month, day] = date.split("-");
    return `${day}/${month}/${year}`;
}

function formatDate(value) {
    if (!value) return "";

    const date = new Date(value);

    return new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Ho_Chi_Minh",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).format(date);
}

function MealPlans() {
    const [plans, setPlans] = useState([]);
    const [recipes, setRecipes] = useState([]);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    const [generatingListId, setGeneratingListId] = useState(null);

    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [selectedPlan, setSelectedPlan] = useState(null);

    const [form, setForm] = useState({
        plan_name: "",
        start_date: "",
        end_date: "",
        items: [
            {
                recipe_id: "",
                planned_date: "",
                meal_type: "breakfast",
                servings: 1,
                notes: "",
            },
        ],
    });

    // Lấy dữ liệu thực đơn và công thức
    const fetchData = async () => {
        try {
            setLoading(true);
            setError("");

            const [plansResponse, recipesResponse] = await Promise.all([
                api.get("/meal-plans"),
                api.get("/recipes"),
            ]);

            setPlans(plansResponse.data.data || []);
            setRecipes(recipesResponse.data.data || []);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Không thể tải dữ liệu thực đơn."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    // Cập nhật thông tin chung
    const handleFormChange = (e) => {
        const { name, value } = e.target;

        setForm((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    // Cập nhật một món ăn
    const handleItemChange = (index, field, value) => {
        setForm((prev) => ({
            ...prev,
            items: prev.items.map((item, i) =>
                i === index
                    ? { ...item, [field]: value }
                    : item
            ),
        }));
    };

    // Thêm món ăn
    const addItem = () => {
        setForm((prev) => ({
            ...prev,
            items: [
                ...prev.items,
                {
                    recipe_id: "",
                    planned_date: prev.start_date,
                    meal_type: "breakfast",
                    servings: 1,
                    notes: "",
                },
            ],
        }));
    };

    // Xóa món khỏi biểu mẫu
    const removeItem = (index) => {
        setForm((prev) => ({
            ...prev,
            items: prev.items.filter((_, i) => i !== index),
        }));
    };

    // Mở biểu mẫu tạo mới
    const openCreateForm = () => {
        window.scrollTo({ top: 0, behavior: "smooth" });
        setEditingId(null);
        setSelectedPlan(null);

        setForm({
            plan_name: "",
            start_date: "",
            end_date: "",
            items: [
                {
                    recipe_id: "",
                    planned_date: "",
                    meal_type: "breakfast",
                    servings: 1,
                    notes: "",
                },
            ],
        });

        setMessage("");
        setError("");
        setShowForm(true);
    };

    // Mở biểu mẫu chỉnh sửa
    const openEditForm = (plan) => {
        window.scrollTo({ top: 0, behavior: "smooth" });
        setEditingId(plan.id);
        setSelectedPlan(null);

        setForm({
            plan_name: plan.plan_name,
            start_date: formatDate(plan.start_date),
            end_date: formatDate(plan.end_date),
            items: plan.items.map((item) => ({
                recipe_id: String(item.recipe_id),
                planned_date: formatDate(item.planned_date),
                meal_type: item.meal_type,
                servings: item.servings,
                notes: item.notes || "",
            })),
        });

        setMessage("");
        setError("");
        setShowForm(true);
    };

    // Lưu thực đơn
    const handleSubmit = async (e) => {
        e.preventDefault();

        setError("");
        setMessage("");

        if (!form.plan_name.trim()) {
            setError("Vui lòng nhập tên thực đơn.");
            return;
        }

        if (!form.start_date || !form.end_date) {
            setError("Vui lòng chọn ngày bắt đầu và kết thúc.");
            return;
        }

        if (form.start_date > form.end_date) {
            setError("Ngày kết thúc phải sau hoặc bằng ngày bắt đầu.");
            return;
        }

        if (form.items.length === 0) {
            setError("Vui lòng thêm ít nhất một món ăn.");
            return;
        }

        for (const item of form.items) {
            if (!item.recipe_id || !item.planned_date) {
                setError("Vui lòng chọn công thức và ngày cho tất cả món ăn.");
                return;
            }

            if (
                item.planned_date < form.start_date ||
                item.planned_date > form.end_date
            ) {
                setError("Ngày của món ăn phải nằm trong khoảng thực đơn.");
                return;
            }

            if (Number(item.servings) < 1) {
                setError("Số khẩu phần phải lớn hơn 0.");
                return;
            }
        }

        const payload = {
            plan_name: form.plan_name.trim(),
            start_date: form.start_date,
            end_date: form.end_date,
            items: form.items.map((item) => ({
                recipe_id: Number(item.recipe_id),
                planned_date: item.planned_date,
                meal_type: item.meal_type,
                servings: Number(item.servings),
                notes: item.notes,
            })),
        };

        try {
            setSaving(true);

            if (editingId) {
                await api.put(`/meal-plans/${editingId}`, payload);
                setMessage("Cập nhật thực đơn thành công.");
            } else {
                await api.post("/meal-plans", payload);
                setMessage("Tạo thực đơn thành công.");
            }

            setShowForm(false);
            setEditingId(null);

            await fetchData();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Không thể lưu thực đơn."
            );
        } finally {
            setSaving(false);
        }
    };

    // Xóa thực đơn
    const handleDelete = async (id) => {
        const confirmed = window.confirm(
            "Bạn có chắc chắn muốn xóa thực đơn này?"
        );

        if (!confirmed) return;

        try {
            await api.delete(`/meal-plans/${id}`);

            setMessage("Xóa thực đơn thành công.");

            if (selectedPlan?.id === id) {
                setSelectedPlan(null);
            }

            await fetchData();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Không thể xóa thực đơn."
            );
        }
    };
// Tạo danh sách mua sắm từ thực đơn
const handleGenerateShoppingList = async (plan) => {
    const confirmed = window.confirm(
        `Bạn có muốn tạo danh sách mua sắm từ thực đơn "${plan.plan_name}" không?`
    );

    if (!confirmed) return;

    try {
        setGeneratingListId(plan.id);
        setError("");
        setMessage("");

        const response = await api.post(
            `/shopping-lists/from-meal-plan/${plan.id}`,
            {
                list_name: `Mua sắm - ${plan.plan_name}`,
            }
        );

        const result = response.data.data;

        setMessage(
            `Tạo danh sách mua sắm thành công! Có ${result.total_items} nguyên liệu cần mua.`
        );
    } catch (err) {
        setError(
            err.response?.data?.message ||
            "Không thể tạo danh sách mua sắm từ thực đơn."
        );
    } finally {
        setGeneratingListId(null);
    }
};
    // Xem chi tiết
    const handleViewDetail = async (id) => {
        window.scrollTo({ top: 0, behavior: "smooth" });
        try {
            setError("");

            const response = await api.get(`/meal-plans/${id}`);
            setSelectedPlan(response.data.data);
            setShowForm(false);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Không thể tải chi tiết thực đơn."
            );
        }
    };

    const getMealLabel = (value) => {
        return mealTypes.find((meal) => meal.value === value)?.label || value;
    };

    if (loading) {
        return <div className="page"><p>Đang tải thực đơn...</p></div>;
    }

    return (
        <div className="page">
            <div className="page-header">
                <div>
                    <p className="eyebrow">PANTRYPAL <span className="eyebrow-divider">/</span> THỰC ĐƠN</p>
                    <h1>Quản lý thực đơn</h1>
                    <p className="subtitle">Lên kế hoạch bữa ăn cho cả tuần, rồi tạo danh sách đi chợ chỉ với một cú nhấp.</p>
                </div>

                <button className="btn btn-primary" type="button" onClick={openCreateForm}>
                    + Tạo thực đơn
                </button>
            </div>

            {error && <div className="error-message" role="alert">{error}</div>}
            {message && <div className="success-message" role="status">{message}</div>}

            {/* Biểu mẫu tạo và chỉnh sửa */}
            {showForm && (
                <section className="content-card">
                    <h2>
                        {editingId ? "Chỉnh sửa thực đơn" : "Tạo thực đơn mới"}
                    </h2>

                    <form onSubmit={handleSubmit}>
                        <div className="form-group">
                            <label>Tên thực đơn</label>
                            <input
                                type="text"
                                name="plan_name"
                                value={form.plan_name}
                                onChange={handleFormChange}
                                placeholder="Ví dụ: Thực đơn tuần 1"
                                required
                            />
                        </div>

                        <div className="form-row">
                            <div className="form-group">
                                <label>Ngày bắt đầu</label>
                                <input
                                    type="date"
                                    name="start_date"
                                    value={form.start_date}
                                    onChange={handleFormChange}
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label>Ngày kết thúc</label>
                                <input
                                    type="date"
                                    name="end_date"
                                    value={form.end_date}
                                    onChange={handleFormChange}
                                    min={form.start_date || undefined}
                                    required
                                />
                            </div>
                        </div>

                        <h3>Danh sách món ăn</h3>

                        {form.items.map((item, index) => (
                            <div className="nested-card" key={index}>
                                <h4>Món ăn {index + 1}</h4>

                                <div className="form-group">
                                    <label>Công thức</label>
                                    <select
                                        value={item.recipe_id}
                                        onChange={(e) =>
                                            handleItemChange(
                                                index,
                                                "recipe_id",
                                                e.target.value
                                            )
                                        }
                                        required
                                    >
                                        <option value="">-- Chọn món ăn --</option>

                                        {recipes.map((recipe) => (
                                            <option
                                                key={recipe.id}
                                                value={recipe.id}
                                            >
                                                {recipe.title}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="form-row">
                                    <div className="form-group">
                                        <label>Ngày ăn</label>
                                        <input
                                            type="date"
                                            value={item.planned_date}
                                            min={form.start_date || undefined}
                                            max={form.end_date || undefined}
                                            onChange={(e) =>
                                                handleItemChange(
                                                    index,
                                                    "planned_date",
                                                    e.target.value
                                                )
                                            }
                                            required
                                        />
                                    </div>

                                    <div className="form-group">
                                        <label>Bữa ăn</label>
                                        <select
                                            value={item.meal_type}
                                            onChange={(e) =>
                                                handleItemChange(
                                                    index,
                                                    "meal_type",
                                                    e.target.value
                                                )
                                            }
                                        >
                                            {mealTypes.map((meal) => (
                                                <option
                                                    key={meal.value}
                                                    value={meal.value}
                                                >
                                                    {meal.label}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div className="form-group">
                                        <label>Khẩu phần</label>
                                        <input
                                            type="number"
                                            min="1"
                                            value={item.servings}
                                            onChange={(e) =>
                                                handleItemChange(
                                                    index,
                                                    "servings",
                                                    e.target.value
                                                )
                                            }
                                            required
                                        />
                                    </div>
                                </div>

                                <div className="form-group">
                                    <label>Ghi chú</label>
                                    <input
                                        type="text"
                                        value={item.notes}
                                        onChange={(e) =>
                                            handleItemChange(
                                                index,
                                                "notes",
                                                e.target.value
                                            )
                                        }
                                        placeholder="Ghi chú nếu có"
                                    />
                                </div>

                                <button className="btn btn-ghost-danger btn-sm"
                                    type="button"
                                    onClick={() => removeItem(index)}
                                    disabled={form.items.length === 1}
                                >
                                    Xóa món
                                </button>
                            </div>
                        ))}

                        <button className="btn btn-secondary btn-dashed" type="button" onClick={addItem}>
                            + Thêm món ăn
                        </button>

                        <div className="form-actions">
                            <button className="btn btn-primary" type="submit" disabled={saving}>
                                {saving ? "Đang lưu..." : "Lưu thực đơn"}
                            </button>

                            <button className="btn btn-secondary"
                                type="button"
                                onClick={() => setShowForm(false)}
                            >
                                Hủy
                            </button>
                        </div>
                    </form>
                </section>
            )}

            {/* Chi tiết thực đơn */}
            {selectedPlan && (
                <section className="content-card">
                    <h2>{selectedPlan.plan_name}</h2>

                    <p className="meta-note">
                        Thời gian: {formatDisplayDate(selectedPlan.start_date)}
                        {" - "}
                        {formatDisplayDate(selectedPlan.end_date)}
                    </p>

                    <h3>Các món trong thực đơn</h3>

                    {selectedPlan.items.length === 0 ? (
                        <p className="status-message">Chưa có món ăn nào.</p>
                    ) : (
                        <div className="plan-item-grid">
                            {selectedPlan.items.map((item) => (
                                <div className="nested-card plan-item-card" key={item.id}>
                                    <span className="badge badge-pending">{getMealLabel(item.meal_type)}</span>
                                    <strong>{item.recipe_title}</strong>
                                    <p className="meta-note">{formatDisplayDate(item.planned_date)} · {item.servings} khẩu phần</p>
                                    {item.notes && <p className="meta-note">{item.notes}</p>}
                                </div>
                            ))}
                        </div>
                    )}

                    <div className="form-actions">

                        <button className="btn btn-primary" type="button" onClick={() => openEditForm(selectedPlan)}>
                        Chỉnh sửa
                    </button>

                    <button className="btn btn-secondary" type="button" onClick={() => setSelectedPlan(null)}>
                        Đóng chi tiết
                    </button>

                    </div>
                </section>
            )}

            {/* Danh sách thực đơn */}
            {!showForm && !selectedPlan && (
                <section className="content-card">
                    <h2>Danh sách thực đơn</h2>

                    {plans.length === 0 ? (
                        <div className="empty-state"><span className="empty-state-icon">📅</span><strong>Chưa có thực đơn nào</strong><p>Hãy tạo thực đơn đầu tiên cho tuần này.</p></div>
                    ) : (
                        <div className="table-container">
                            <table>
                                <thead>
                                    <tr>
                                        <th>Tên thực đơn</th>
                                        <th>Ngày bắt đầu</th>
                                        <th>Ngày kết thúc</th>
                                        <th>Số món</th>
                                        <th>Thao tác</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {plans.map((plan) => (
                                        <tr key={plan.id}>
                                            <td><strong>{plan.plan_name}</strong></td>
                                            <td>{formatDisplayDate(plan.start_date)}</td>
                                            <td>{formatDisplayDate(plan.end_date)}</td>
                                            <td>{plan.items?.length || 0}</td>
                                            <td>
                                                <div className="action-group">
                                                <button className="btn btn-secondary btn-sm" type="button"
                                                    onClick={() =>
                                                        handleViewDetail(plan.id)
                                                    }
                                                >
                                                    Chi tiết
                                                </button>

                                                <button className="btn btn-secondary btn-sm" type="button"
                                                    onClick={() =>
                                                        openEditForm(plan)
                                                    }
                                                >
                                                    Sửa
                                                </button>
                                                <button className="btn btn-primary btn-sm" type="button"
                                                    onClick={() => handleGenerateShoppingList(plan)}
                                                    disabled={generatingListId !== null}
                                                    >
                                                    {generatingListId === plan.id
                                                    ? "Đang tạo..."
                                                    : "Tạo danh sách mua sắm"}
                                                </button>
                                                <button className="btn btn-danger btn-sm" type="button"
                                                    onClick={() =>
                                                        handleDelete(plan.id)
                                                    }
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
            )}
        </div>
    );
}

export default MealPlans;
