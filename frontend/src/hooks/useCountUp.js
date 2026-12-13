import { useEffect, useRef, useState } from "react";

function prefersReducedMotion() {
    return typeof window !== "undefined"
        && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

// Đếm từ giá trị cũ lên giá trị mới trong `duration` ms (ease-out).
// Người dùng bật "giảm chuyển động" thì hiện số cuối ngay, không chạy hiệu ứng.
export default function useCountUp(target, duration = 900) {
    const end = Number(target) || 0;
    const reduced = prefersReducedMotion();
    const [value, setValue] = useState(0);
    const fromRef = useRef(0);

    useEffect(() => {
        if (reduced) {
            fromRef.current = end;
            return undefined;
        }

        const from = fromRef.current;
        const start = performance.now();
        let frame;

        const tick = (now) => {
            const progress = Math.min((now - start) / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            setValue(Math.round(from + (end - from) * eased));
            if (progress < 1) {
                frame = requestAnimationFrame(tick);
            } else {
                fromRef.current = end;
            }
        };

        frame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame);
    }, [end, duration, reduced]);

    return reduced ? end : value;
}
