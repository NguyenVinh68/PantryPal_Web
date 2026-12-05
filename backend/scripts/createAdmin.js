const bcrypt = require("bcryptjs");
const db = require("../src/config/db");

/**
 * Create or promote an Admin user safely via CLI (no public admin signup).
 * Usage:
 *   node scripts/createAdmin.js --email admin@pantrypal.local --password "YourStrongPassword123" --name "PantryPal Admin"
 */
function parseArgs(argv) {
    const args = {};
    for (let i = 0; i < argv.length; i++) {
        if (argv[i].startsWith("--") && i + 1 < argv.length) {
            args[argv[i].slice(2)] = argv[i + 1];
            i++;
        }
    }
    return args;
}

async function main() {
    const args = parseArgs(process.argv.slice(2));
    const email = (args.email || process.env.ADMIN_EMAIL || "").trim().toLowerCase();
    const password = args.password || process.env.ADMIN_PASSWORD || "";
    const fullName = (args.name || process.env.ADMIN_NAME || "PantryPal Admin").trim();

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        console.error("Invalid or missing --email.");
        process.exit(1);
    }

    if (typeof password !== "string" || password.length < 12) {
        console.error("Password must be at least 12 characters (--password).");
        process.exit(1);
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const [existing] = await db.query(
        "SELECT id, email, role FROM users WHERE email = ? LIMIT 1",
        [email]
    );

    if (existing.length > 0) {
        await db.query(
            "UPDATE users SET full_name = ?, password_hash = ?, role = 'admin', account_status = 'active' WHERE id = ?",
            [fullName, passwordHash, existing[0].id]
        );
        console.log(`Updated existing user ID ${existing[0].id} (${email}) to role=admin.`);
    } else {
        const [result] = await db.query(
            "INSERT INTO users (full_name, email, password_hash, role, account_status) VALUES (?, ?, ?, 'admin', 'active')",
            [fullName, email, passwordHash]
        );
        console.log(`Created admin user ID ${result.insertId} (${email}).`);
    }

    process.exit(0);
}

main().catch((err) => {
    console.error("Failed to create admin:", err.message);
    process.exit(1);
});
