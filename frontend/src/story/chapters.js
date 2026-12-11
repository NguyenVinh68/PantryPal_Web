// "Một ngày trong bếp" — mỗi trang của PantryPal là một chương của câu chuyện.
// Dữ liệu này dùng chung cho thanh điều hướng, tiêu đề trang, nút "Chương tiếp theo"
// và hành trình trên trang Tổng quan, để câu chuyện luôn nhất quán ở mọi nơi.

export const chapters = [
    {
        path: "/",
        icon: "home",
        nav: "Tổng quan",
        number: 0,
        kicker: "Mở đầu",
        title: "Một ngày trong bếp",
        line: "Nhìn toàn cảnh căn bếp và chọn việc nên làm trước.",
        emoji: "🌤️",
    },
    {
        path: "/inventory",
        icon: "pantry",
        nav: "Kho thực phẩm",
        number: 1,
        kicker: "Mở tủ lạnh",
        title: "Nhà mình đang có gì?",
        line: "Biết rõ từng nguyên liệu và món nào cần dùng trước.",
        emoji: "🧊",
    },
    {
        path: "/recipes",
        icon: "recipe",
        nav: "Công thức của tôi",
        number: 2,
        kicker: "Chọn món",
        title: "Từ nguyên liệu thành món ăn",
        line: "Ghép những gì đang có thành món nấu được ngay.",
        emoji: "📖",
    },
    {
        path: "/ai",
        icon: "sparkle",
        nav: "Trợ lý AI",
        number: 3,
        kicker: "Hỏi bếp phó",
        title: "Bí ý tưởng? Hỏi trợ lý",
        line: "Trợ lý AI gợi ý dựa trên chính kho nhà bạn.",
        emoji: "✨",
    },
    {
        path: "/meal-plans",
        icon: "calendar",
        nav: "Thực đơn",
        number: 4,
        kicker: "Lên thực đơn",
        title: "Xếp món vào từng bữa",
        line: "Một tuần ăn uống có kế hoạch, không còn câu hỏi “nay ăn gì?”.",
        emoji: "📅",
    },
    {
        path: "/shopping-list",
        icon: "cart",
        nav: "Danh sách mua sắm",
        number: 5,
        kicker: "Đi chợ",
        title: "Chỉ mua đúng thứ còn thiếu",
        line: "Danh sách gọn gàng, tick từng món khi đã vào giỏ.",
        emoji: "🛒",
    },
    {
        path: "/friends",
        icon: "friends",
        nav: "Bạn bè",
        number: 6,
        kicker: "Nấu & sẻ chia",
        title: "Món ngon là để chia sẻ",
        line: "Gửi công thức tâm đắc cho bạn bè và lưu món của họ.",
        emoji: "🤝",
    },
];

export function getChapter(path) {
    return chapters.find((chapter) => chapter.path === path) || chapters[0];
}

// Chương kế tiếp theo thứ tự câu chuyện; chương cuối quay về phần mở đầu.
export function getNextChapter(path) {
    const index = chapters.findIndex((chapter) => chapter.path === path);
    return chapters[(index + 1) % chapters.length];
}

export function greetingFor(date = new Date()) {
    const hour = date.getHours();
    if (hour < 5) return { text: "Khuya rồi", scene: "night" };
    if (hour < 11) return { text: "Chào buổi sáng", scene: "morning" };
    if (hour < 14) return { text: "Chào buổi trưa", scene: "noon" };
    if (hour < 18) return { text: "Chào buổi chiều", scene: "afternoon" };
    if (hour < 22) return { text: "Chào buổi tối", scene: "evening" };
    return { text: "Khuya rồi", scene: "night" };
}

/**
 * Chọn chương nên làm tiếp theo trên trang Tổng quan.
 *
 * @param {object} stats
 * @param {number} stats.pantryCount    số nguyên liệu trong kho
 * @param {number} stats.urgentCount    số nguyên liệu hết hạn trong 3 ngày tới
 * @param {number} stats.expiredCount   số nguyên liệu đã quá hạn
 * @param {number} stats.recipeCount    số công thức của người dùng
 * @param {number} stats.planCount      số thực đơn
 * @param {number} stats.openListCount  số danh sách mua sắm chưa hoàn thành
 * @param {number} stats.friendCount    số bạn bè
 * @returns {{ path: string, reason: string }} đường dẫn chương + một câu giải thích ngắn
 */
export function pickNextChapter(stats) {
    // TODO(human): quyết định chương nào là "việc nên làm tiếp theo" dựa trên stats.
    // Bản tạm dưới đây luôn gợi ý mở kho; hãy thay bằng logic ưu tiên của bạn.
    return { path: "/inventory", reason: "Bắt đầu bằng việc xem trong tủ có gì." };
}
