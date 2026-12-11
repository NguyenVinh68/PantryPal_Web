import { Link, useLocation } from "react-router-dom";
import { getChapter, getNextChapter } from "../story/chapters";
import Icon from "./Icon";

// Dòng nhỏ phía trên tiêu đề trang: "CHƯƠNG 1 · MỞ TỦ LẠNH".
export function ChapterEyebrow() {
    const { pathname } = useLocation();
    const chapter = getChapter(pathname);

    return (
        <p className="eyebrow chapter-eyebrow">
            <span className="chapter-badge" aria-hidden="true">{chapter.emoji}</span>
            {chapter.number === 0 ? "MỞ ĐẦU" : `CHƯƠNG ${chapter.number}`}
            <span className="eyebrow-divider">·</span>
            {(chapter.number === 0 ? chapter.title : chapter.kicker).toUpperCase()}
        </p>
    );
}

// Thẻ cuối trang dẫn sang chương kế tiếp, để người dùng "đọc tiếp" câu chuyện.
export function NextChapter() {
    const { pathname } = useLocation();
    const next = getNextChapter(pathname);
    const isEnding = next.number === 0;

    return (
        <Link to={next.path} className="next-chapter">
            <span className="next-chapter-emoji" aria-hidden="true">{next.emoji}</span>
            <span className="next-chapter-copy">
                <small>{isEnding ? "Hết một vòng — quay về" : `Chương tiếp theo · ${next.number}`}</small>
                <strong>{isEnding ? "Toàn cảnh căn bếp" : next.kicker}</strong>
                <span>{next.line}</span>
            </span>
            <span className="next-chapter-arrow" aria-hidden="true">
                <Icon name="arrow" size={20} />
            </span>
        </Link>
    );
}
