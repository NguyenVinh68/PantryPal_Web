import { useEffect, useState } from "react";
import Icon from "./Icon";

// Câu chuyện mở màn ở trang đăng nhập/đăng ký: 4 cảnh tự chuyển như "story",
// mỗi cảnh có minh họa riêng và thanh tiến trình. Bấm vào thanh để nhảy cảnh.
const scenes = [
    {
        time: "7:00 sáng",
        title: "Mở tủ lạnh, biết ngay nhà có gì.",
        text: "Hộp cá hồi sắp hết hạn được đưa lên đầu, không còn bị quên ở góc tủ.",
        art: ["🧊", "🐟", "🥚", "🍅"],
        note: "Cá hồi · còn 1 ngày",
    },
    {
        time: "12:00 trưa",
        title: "Chọn món từ chính nguyên liệu đó.",
        text: "Công thức nào nấu được ngay sẽ sáng lên, món nào thiếu gì cũng ghi rõ.",
        art: ["📖", "🍳", "🧄", "🌿"],
        note: "Có thể nấu ngay · 100%",
    },
    {
        time: "5:00 chiều",
        title: "Lên thực đơn, đi chợ đúng thứ còn thiếu.",
        text: "Danh sách mua sắm tự tạo từ thực đơn tuần — tick từng món khi vào giỏ.",
        art: ["📅", "🛒", "🥬", "🧅"],
        note: "Còn 2 món cần mua",
    },
    {
        time: "7:00 tối",
        title: "Bữa tối ngon — và gửi công thức cho bạn.",
        text: "Món tâm đắc được chia sẻ với bạn bè; họ lưu một bản riêng để nấu theo.",
        art: ["🍲", "🤝", "✨", "💚"],
        note: "Đã chia sẻ với 3 bạn",
    },
];

const SCENE_MS = 5000;

function StoryShowcase() {
    const [index, setIndex] = useState(0);
    const [paused, setPaused] = useState(false);

    useEffect(() => {
        // Bật "giảm chuyển động" thì không tự chuyển cảnh; vẫn bấm thanh để xem từng cảnh.
        const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
        if (paused || reduced) return undefined;
        const timer = setTimeout(() => setIndex((i) => (i + 1) % scenes.length), SCENE_MS);
        return () => clearTimeout(timer);
    }, [index, paused]);

    const scene = scenes[index];

    return (
        <aside
            className="auth-showcase story-showcase"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
        >
            <div className="auth-showcase-brand">
                <span className="brand-icon"><Icon name="leaf" size={20} strokeWidth={2} /></span>
                PantryPal
            </div>

            <div className="story-progress" role="tablist" aria-label="Các cảnh trong câu chuyện">
                {scenes.map((item, i) => (
                    <button
                        key={item.time}
                        type="button"
                        role="tab"
                        aria-selected={i === index}
                        aria-label={`Cảnh ${i + 1}: ${item.time}`}
                        className={`story-bar ${i < index ? "is-done" : ""} ${i === index ? "is-active" : ""}`}
                        style={{ "--scene-ms": `${SCENE_MS}ms` }}
                        onClick={() => setIndex(i)}
                    >
                        <span className={paused ? "is-paused" : ""} />
                    </button>
                ))}
            </div>

            {/* key={index} làm React dựng lại khối này mỗi cảnh → hiệu ứng vào chạy lại */}
            <div className="story-scene" key={index} aria-live="polite">
                <div className="story-art" aria-hidden="true">
                    <span className="story-art-main">{scene.art[0]}</span>
                    {scene.art.slice(1).map((emoji, i) => (
                        <span key={emoji} className={`story-art-orbit orbit-${i + 1}`}>{emoji}</span>
                    ))}
                    <span className="story-art-note"><i /> {scene.note}</span>
                </div>

                <div className="story-copy">
                    <span className="story-time">{scene.time}</span>
                    <h2>{scene.title}</h2>
                    <p>{scene.text}</p>
                </div>
            </div>

            <p className="story-footer">Một ngày trong bếp cùng PantryPal · cảnh {index + 1}/{scenes.length}</p>
        </aside>
    );
}

export default StoryShowcase;
