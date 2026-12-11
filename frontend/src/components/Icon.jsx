// Bộ icon nét mảnh dùng chung (stroke = currentColor)
const paths = {
    arrow: (
        <path d="M5 12h14M13 6l6 6-6 6" />
    ),
    home: (
        <>
            <path d="M3 10.5 12 3l9 7.5" />
            <path d="M5 9.5V20h5v-6h4v6h5V9.5" />
        </>
    ),
    pantry: (
        <>
            <rect x="4" y="3" width="16" height="18" rx="2.5" />
            <path d="M4 10h16M9 6.5h1M9 13.5h1" />
        </>
    ),
    recipe: (
        <>
            <path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3V4Z" />
            <path d="M5 17a3 3 0 0 1 3-3h11M9 8h6" />
        </>
    ),
    sparkle: (
        <>
            <path d="M12 3.5 13.8 9a2 2 0 0 0 1.2 1.2l5.5 1.8-5.5 1.8a2 2 0 0 0-1.2 1.2L12 20.5 10.2 15A2 2 0 0 0 9 13.8L3.5 12 9 10.2A2 2 0 0 0 10.2 9L12 3.5Z" />
        </>
    ),
    friends: (
        <>
            <circle cx="9" cy="8" r="3.5" />
            <path d="M2.5 20a6.5 6.5 0 0 1 13 0" />
            <path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.2a6.5 6.5 0 0 1 3.5 5.8" />
        </>
    ),
    calendar: (
        <>
            <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
            <path d="M3.5 10h17M8 3v4M16 3v4" />
        </>
    ),
    cart: (
        <>
            <path d="M3 4h2.2l2.3 11.2a1.5 1.5 0 0 0 1.5 1.2h8.6a1.5 1.5 0 0 0 1.5-1.1L21 8H6.1" />
            <circle cx="9.5" cy="20" r="1.2" />
            <circle cx="17" cy="20" r="1.2" />
        </>
    ),
    logout: (
        <>
            <path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4" />
            <path d="M10 16.5 5.5 12 10 7.5M5.5 12H15" />
        </>
    ),
    leaf: (
        <>
            <path d="M5 19c0-8 5-13 15-14-1 10-6 15-14 15" />
            <path d="M5 19c3-4 6-6.5 9.5-8.5" />
        </>
    ),
};

function Icon({ name, size = 20, className = "", strokeWidth = 1.8 }) {
    return (
        <svg
            className={`icon ${className}`}
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            focusable="false"
        >
            {paths[name]}
        </svg>
    );
}

export default Icon;
