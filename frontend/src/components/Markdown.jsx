// Bộ hiển thị Markdown tối giản cho câu trả lời AI.
// Chỉ tạo phần tử React (không dùng innerHTML) nên an toàn với nội dung từ AI.
// Hỗ trợ: tiêu đề (#), danh sách (-, *, 1.), đường kẻ (---), **đậm**, *nghiêng*, `code`.

const INLINE_PATTERN = /(\*\*[^*]+\*\*|__[^_]+__|\*[^*\s][^*]*\*|`[^`]+`)/g;

function renderInline(text, keyPrefix) {
    return text.split(INLINE_PATTERN).filter(Boolean).map((part, index) => {
        const key = `${keyPrefix}-${index}`;
        if ((part.startsWith("**") && part.endsWith("**")) || (part.startsWith("__") && part.endsWith("__"))) {
            return <strong key={key}>{part.slice(2, -2)}</strong>;
        }
        if (part.startsWith("`") && part.endsWith("`")) {
            return <code key={key}>{part.slice(1, -1)}</code>;
        }
        if (part.length > 2 && part.startsWith("*") && part.endsWith("*")) {
            return <em key={key}>{part.slice(1, -1)}</em>;
        }
        return part;
    });
}

function parseBlocks(source) {
    const blocks = [];
    let paragraph = [];
    let list = null;

    const flushParagraph = () => {
        if (paragraph.length) {
            blocks.push({ type: "p", lines: paragraph });
            paragraph = [];
        }
    };
    const flushList = () => {
        if (list) {
            blocks.push(list);
            list = null;
        }
    };

    for (const rawLine of String(source || "").replace(/\r\n?/g, "\n").split("\n")) {
        const line = rawLine.trim();

        if (!line) {
            flushParagraph();
            flushList();
            continue;
        }

        if (/^(-{3,}|\*{3,}|_{3,})$/.test(line)) {
            flushParagraph();
            flushList();
            blocks.push({ type: "hr" });
            continue;
        }

        const heading = line.match(/^(#{1,6})\s+(.*)$/);
        if (heading) {
            flushParagraph();
            flushList();
            blocks.push({ type: "h", level: heading[1].length, text: heading[2] });
            continue;
        }

        const bullet = line.match(/^[-*+•]\s+(.*)$/);
        const numbered = line.match(/^(\d+)[.)]\s+(.*)$/);
        if (bullet || numbered) {
            flushParagraph();
            const ordered = Boolean(numbered);
            if (!list || list.ordered !== ordered) {
                flushList();
                list = { type: "list", ordered, start: numbered ? Number(numbered[1]) : 1, items: [] };
            }
            list.items.push(bullet ? bullet[1] : numbered[2]);
            continue;
        }

        flushList();
        paragraph.push(line);
    }

    flushParagraph();
    flushList();
    return blocks;
}

function Markdown({ text, className = "" }) {
    const blocks = parseBlocks(text);

    return (
        <div className={`markdown ${className}`}>
            {blocks.map((block, index) => {
                const key = `b-${index}`;
                if (block.type === "hr") return <hr key={key} />;
                if (block.type === "h") {
                    const Tag = block.level <= 2 ? "h3" : "h4";
                    return <Tag key={key}>{renderInline(block.text, key)}</Tag>;
                }
                if (block.type === "list") {
                    const ListTag = block.ordered ? "ol" : "ul";
                    return (
                        <ListTag key={key} start={block.ordered ? block.start : undefined}>
                            {block.items.map((item, itemIndex) => (
                                <li key={`${key}-${itemIndex}`}>{renderInline(item, `${key}-${itemIndex}`)}</li>
                            ))}
                        </ListTag>
                    );
                }
                return (
                    <p key={key}>
                        {block.lines.map((line, lineIndex) => (
                            <span key={`${key}-${lineIndex}`}>
                                {lineIndex > 0 && <br />}
                                {renderInline(line, `${key}-${lineIndex}`)}
                            </span>
                        ))}
                    </p>
                );
            })}
        </div>
    );
}

export default Markdown;
