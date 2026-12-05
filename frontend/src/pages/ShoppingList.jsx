
import { useEffect, useState } from "react";
import api from "../services/api";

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

function ShoppingList() {
    const [lists, setLists] = useState([]);
    const [ingredients, setIngredients] = useState([]);
    const [selectedList, setSelectedList] = useState(null);

    const [isEditing, setIsEditing] = useState(false);
    const [showForm, setShowForm] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    const initialForm = {
        list_name: "",
        status: "active",
        items: [
            {
                name: "",
                ingredient_id: "",
                food_type: "other",
                quantity: 1,
                unit: "",
                is_purchased: false,
                notes: ""
            }
        ]
    };

    const [form, setForm] = useState(initialForm);

    useEffect(() => {
        fetchData();
    }, []);

    async function fetchData() {
        try {
            const [listResponse, ingredientResponse] = await Promise.all([
                api.get("/shopping-lists"),
                api.get("/ingredients/catalog")
            ]);

            setLists(listResponse.data.data);
            setIngredients(ingredientResponse.data.data);
        } catch (err) {
            setError("Không thể tải dữ liệu danh sách mua sắm.");
        }
    }

    function handleNameChange(value) {
        setForm((prev) => ({
            ...prev,
            list_name: value
        }));
    }

    function handleItemChange(index, field, value) {
        setForm((prev) => {
            const updatedItems = [...prev.items];

            updatedItems[index] = {
                ...updatedItems[index],
                [field]: value
            };

            if (field === "name") {
                const normalizedName = value.trim().toLocaleLowerCase("vi");
                const ingredient = ingredients.find(
                    (item) => item.name.trim().toLocaleLowerCase("vi") === normalizedName
                );
                updatedItems[index].ingredient_id = ingredient ? String(ingredient.id) : "";
                if (ingredient?.default_unit) {
                    updatedItems[index].unit = ingredient.default_unit;
                }
                if (ingredient) {
                    updatedItems[index].food_type = getCatalogFoodType(ingredient.category);
                }
            }

            return {
                ...prev,
                items: updatedItems
            };
        });
    }

    function addItem() {
        setForm((prev) => ({
            ...prev,
            items: [
                ...prev.items,
                {
                    name: "",
                    ingredient_id: "",
                    food_type: "other",
                    quantity: 1,
                    unit: "",
                    is_purchased: false,
                    notes: ""
                }
            ]
        }));
    }

    function removeItem(index) {
        setForm((prev) => ({
            ...prev,
            items: prev.items.filter((_, i) => i !== index)
        }));
    }

    function openCreateForm() {
        setSelectedList(null);
        setForm(initialForm);
        setIsEditing(false);
        setShowForm(true);
        setMessage("");
        setError("");
    }

    function openEditForm(list) {
        setSelectedList(list);

        setForm({
            list_name: list.list_name,
            status: list.status,
            items: list.items.map((item) => ({
                name: item.ingredient_name || "",
                ingredient_id: item.ingredient_id === null ? "" : String(item.ingredient_id),
                food_type: item.food_type || "other",
                quantity: Number(item.quantity),
                unit: item.unit,
                is_purchased: Boolean(item.is_purchased),
                notes: item.notes || ""
            }))
        });

        setIsEditing(true);
        setShowForm(true);
        setMessage("");
        setError("");
    }

    async function handleSubmit(event) {
        event.preventDefault();

        setMessage("");
        setError("");

        if (!form.list_name.trim()) {
            setError("Vui lòng nhập tên danh sách.");
            return;
        }

        if (form.items.length === 0) {
            setError("Danh sách phải có ít nhất một nguyên liệu.");
            return;
        }

        for (const item of form.items) {
            if (!item.name.trim()) {
                setError("Vui lòng nhập tên nguyên liệu.");
                return;
            }

            if (Number(item.quantity) < 0 || item.quantity === "") {
                setError("Số lượng nguyên liệu không hợp lệ.");
                return;
            }

            if (!item.unit.trim()) {
                setError("Vui lòng nhập đơn vị nguyên liệu.");
                return;
            }
        }

        const payload = {
            list_name: form.list_name.trim(),
            status: form.status,
            items: form.items.map((item) => ({
                name: item.name.trim(),
                ingredient_id: item.ingredient_id ? Number(item.ingredient_id) : null,
                food_type: item.food_type || "other",
                quantity: Number(item.quantity),
                unit: item.unit.trim(),
                is_purchased: item.is_purchased,
                notes: item.notes.trim()
            }))
        };

        try {
            if (isEditing && selectedList) {
                await api.put(`/shopping-lists/${selectedList.id}`, payload);
                setMessage("Cập nhật danh sách mua sắm thành công.");
            } else {
                await api.post("/shopping-lists", payload);
                setMessage("Tạo danh sách mua sắm thành công.");
            }

            setShowForm(false);
            setIsEditing(false);
            setSelectedList(null);
            setForm(initialForm);

            await fetchData();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Không thể lưu danh sách mua sắm."
            );
        }
    }

    async function handleDelete(id) {
        if (!window.confirm("Bạn có chắc chắn muốn xóa danh sách này?")) {
            return;
        }

        try {
            await api.delete(`/shopping-lists/${id}`);

            setMessage("Xóa danh sách mua sắm thành công.");
            setSelectedList(null);

            await fetchData();
        } catch (err) {
            setError("Không thể xóa danh sách mua sắm.");
        }
    }

    async function handlePurchaseChange(listId, itemId, checked) {
        try {
            await api.patch(
                `/shopping-lists/${listId}/items/${itemId}`,
                {
                    is_purchased: checked
                }
            );

            await fetchData();

            if (selectedList?.id === listId) {
                const response = await api.get(`/shopping-lists/${listId}`);
                setSelectedList(response.data.data);
            }
        } catch (err) {
            setError("Không thể cập nhật trạng thái nguyên liệu.");
        }
    }

    async function openDetail(id) {
        try {
            const response = await api.get(`/shopping-lists/${id}`);

            setSelectedList(response.data.data);
            setShowForm(false);
            setError("");
        } catch (err) {
            setError("Không thể lấy chi tiết danh sách.");
        }
    }

    function cancelForm() {
        setShowForm(false);
        setIsEditing(false);
        setSelectedList(null);
        setForm(initialForm);
    }

    return (
        <div className="page">
            <div className="page-header">
                <div>
                    <h1>Danh sách mua sắm</h1>
                    <p>Quản lý các nguyên liệu cần mua.</p>
                </div>

                <button onClick={openCreateForm}>
                    + Tạo danh sách
                </button>
            </div>

            {message && (
                <div className="success-message">
                    {message}
                </div>
            )}

            {error && (
                <div className="error-message">
                    {error}
                </div>
            )}

            {showForm && (
                <div className="content-card">
                    <h2>
                        {isEditing
                            ? "Chỉnh sửa danh sách"
                            : "Tạo danh sách mua sắm"}
                    </h2>

                    <form onSubmit={handleSubmit}>
                        <div className="form-group">
                            <label>Tên danh sách</label>
                            <input
                                type="text"
                                value={form.list_name}
                                onChange={(e) =>
                                    handleNameChange(e.target.value)
                                }
                                placeholder="Ví dụ: Mua sắm tuần 1"
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label>Trạng thái</label>
                            <select
                                value={form.status}
                                onChange={(e) =>
                                    setForm((prev) => ({
                                        ...prev,
                                        status: e.target.value
                                    }))
                                }
                            >
                                <option value="active">Đang thực hiện</option>
                                <option value="completed">Hoàn thành</option>
                            </select>
                        </div>

                        <h3>Nguyên liệu cần mua</h3>

                        {form.items.map((item, index) => (
                            <div className="content-card" key={index}>
                                <h4>Nguyên liệu {index + 1}</h4>

                                <div className="form-group">
                                    <label>Nguyên liệu</label>
                                    <input
                                        type="text"
                                        list="shopping-ingredient-catalog"
                                        value={item.name}
                                        maxLength="100"
                                        placeholder="Ví dụ: thịt gà, nấm đùi gà..."
                                        onChange={(e) =>
                                            handleItemChange(
                                                index,
                                                "name",
                                                e.target.value
                                            )
                                        }
                                        required
                                    />
                                    <span className="ingredient-type-hint">
                                        {getFoodIcon(item.food_type)} {item.ingredient_id ? "Có trong danh mục" : "Nguyên liệu tự nhập"}
                                    </span>
                                </div>

                                <div className="form-group">
                                    <label>Loại thực phẩm</label>
                                    <select
                                        value={item.food_type}
                                        onChange={(e) =>
                                            handleItemChange(index, "food_type", e.target.value)
                                        }
                                    >
                                        {foodTypes.map((type) => (
                                            <option key={type.value} value={type.value}>
                                                {type.icon} {type.label}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="form-row">
                                    <div className="form-group">
                                        <label>Số lượng</label>
                                        <input
                                            type="number"
                                            min="0"
                                            step="0.01"
                                            value={item.quantity}
                                            onChange={(e) =>
                                                handleItemChange(
                                                    index,
                                                    "quantity",
                                                    e.target.value
                                                )
                                            }
                                            required
                                        />
                                    </div>

                                    <div className="form-group">
                                        <label>Đơn vị</label>
                                        <input
                                            type="text"
                                            value={item.unit}
                                            onChange={(e) =>
                                                handleItemChange(
                                                    index,
                                                    "unit",
                                                    e.target.value
                                                )
                                            }
                                            placeholder="kg, củ, quả..."
                                            required
                                        />
                                    </div>
                                </div>

                                <div className="form-group">
                                    <label>Ghi chú</label>
                                    <input
                                        type="text"
                                        value={item.notes}
                                        maxLength="255"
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

                                <button
                                    type="button"
                                    onClick={() => removeItem(index)}
                                >
                                    Xóa nguyên liệu
                                </button>
                            </div>
                        ))}

                        <datalist id="shopping-ingredient-catalog">
                            {ingredients.map((ingredient) => (
                                <option key={ingredient.id} value={ingredient.name} />
                            ))}
                        </datalist>

                        <button
                            type="button"
                            onClick={addItem}
                        >
                            + Thêm nguyên liệu
                        </button>

                        <div className="form-actions">
                            <button type="submit">
                                {isEditing ? "Cập nhật" : "Lưu danh sách"}
                            </button>

                            <button
                                type="button"
                                onClick={cancelForm}
                            >
                                Hủy
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {selectedList && (
                <div className="content-card">
                    <div className="page-header">
                        <div>
                            <h2>{selectedList.list_name}</h2>
                            <p>
                                Trạng thái:{" "}
                                {selectedList.status === "active"
                                    ? "Đang thực hiện"
                                    : "Hoàn thành"}
                            </p>
                        </div>

                        <button onClick={() => setSelectedList(null)}>
                            Đóng chi tiết
                        </button>
                    </div>

                    <h3>Nguyên liệu</h3>

                    {selectedList.items.length === 0 ? (
                        <p>Danh sách chưa có nguyên liệu.</p>
                    ) : (
                        <div className="table-container">
                            <table>
                                <thead>
                                    <tr>
                                        <th>Đã mua</th>
                                        <th>Nguyên liệu</th>
                                        <th>Số lượng</th>
                                        <th>Ghi chú</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {selectedList.items.map((item) => (
                                        <tr key={item.id}>
                                            <td>
                                                <input
                                                    type="checkbox"
                                                    checked={Boolean(item.is_purchased)}
                                                    onChange={(e) =>
                                                        handlePurchaseChange(
                                                            selectedList.id,
                                                            item.id,
                                                            e.target.checked
                                                        )
                                                    }
                                                />
                                            </td>

                                            <td><span className="food-icon" aria-hidden="true">{getFoodIcon(item.food_type)}</span>{" "}{item.ingredient_name}</td>

                                            <td>
                                                {item.quantity} {item.unit}
                                            </td>

                                            <td>{item.notes || "—"}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}

            {!showForm && !selectedList && (
                <div className="content-card">
                    <h2>Tất cả danh sách</h2>

                    {lists.length === 0 ? (
                        <p>Chưa có danh sách mua sắm nào.</p>
                    ) : (
                        <div className="table-container">
                            <table>
                                <thead>
                                    <tr>
                                        <th>Tên danh sách</th>
                                        <th>Số nguyên liệu</th>
                                        <th>Trạng thái</th>
                                        <th>Thao tác</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {lists.map((list) => (
                                        <tr key={list.id}>
                                            <td>{list.list_name}</td>

                                            <td>{list.items.length}</td>

                                            <td>
                                                {list.status === "active"
                                                    ? "Đang thực hiện"
                                                    : "Hoàn thành"}
                                            </td>

                                            <td>
                                                <button
                                                    onClick={() =>
                                                        openDetail(list.id)
                                                    }
                                                >
                                                    Chi tiết
                                                </button>

                                                <button
                                                    onClick={() =>
                                                        openEditForm(list)
                                                    }
                                                >
                                                    Sửa
                                                </button>

                                                <button
                                                    onClick={() =>
                                                        handleDelete(list.id)
                                                    }
                                                >
                                                    Xóa
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

export default ShoppingList;
