// Simple verification code generator
// NOTE: This is client-side only and not cryptographically secure against determined attackers.
// It serves to prevent casual tampering of screenshots.

const SECRET_SALT = "KarutaRules2026"; // Change this to something secret if needed

function generateVerificationCode(score, timestampStr) {
    // timestampStr should be in format "YYYY/MM/DD HH:MM"
    const rawString = `${score}:${timestampStr}:${SECRET_SALT}`;

    // Simple hash function (DJB2 variant)
    let hash = 5381;
    for (let i = 0; i < rawString.length; i++) {
        hash = ((hash << 5) + hash) + rawString.charCodeAt(i); /* hash * 33 + c */
    }

    // Convert to positive hex string
    let hex = (hash >>> 0).toString(16).toUpperCase();

    // Pad or trim to ensure consistent look, e.g., 8 chars
    while (hex.length < 8) {
        hex = "0" + hex;
    }

    // Format as XXXX-XXXX
    return `${hex.substring(0, 4)}-${hex.substring(4, 8)}`;
}

function getCurrentTimestamp() {
    const now = new Date();
    const YYYY = now.getFullYear();
    const MM = String(now.getMonth() + 1).padStart(2, '0');
    const DD = String(now.getDate()).padStart(2, '0');
    const HH = String(now.getHours()).padStart(2, '0');
    const MIN = String(now.getMinutes()).padStart(2, '0');
    return `${YYYY}/${MM}/${DD} ${HH}:${MIN}`;
}
