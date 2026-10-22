// Checks profile edits before they are saved.
// Only the fields listed in RULES can be changed, so id, email, role and
// passwordHash can never be edited through the profile route.

const URL_PATTERN = /^https?:\/\/\S+$/i;
const PHONE_PATTERN = /^[+()\d\s-]{7,20}$/;

// Builds a check for a text field.
function text(maxLength, options = {}) {
    const { required = false, pattern = null, patternMessage = "" } = options;

    return (value, field) => {
        if (value === undefined || value === null || value === "") {
            return required ? `${field} is required.` : null;
        }
        if (typeof value !== "string") {
            return `${field} must be text.`;
        }

        const clean = value.trim();

        if (required && !clean) {
            return `${field} is required.`;
        }
        if (clean.length > maxLength) {
            return `${field} must be at most ${maxLength} characters.`;
        }
        if (pattern && clean && !pattern.test(clean)) {
            return patternMessage || `${field} is not valid.`;
        }
        return null;
    };
}

// Builds a check for a list of short texts (for example, skills).
function textList(maxItems, maxLength) {
    return (value, field) => {
        if (value === undefined) {
            return null;
        }
        if (!Array.isArray(value)) {
            return `${field} must be a list.`;
        }
        if (value.length > maxItems) {
            return `${field} can have at most ${maxItems} items.`;
        }
        for (const item of value) {
            if (typeof item !== "string" || !item.trim()) {
                return `Each item in ${field} must be non-empty text.`;
            }
            if (item.trim().length > maxLength) {
                return `Each item in ${field} must be at most ${maxLength} characters.`;
            }
        }
        return null;
    };
}

const phone = text(20, {
    pattern: PHONE_PATTERN,
    patternMessage: "Please enter a valid phone number.",
});

const link = (label) =>
    text(200, {
        pattern: URL_PATTERN,
        patternMessage: `${label} must start with http:// or https://`,
    });

// Fields each account type is allowed to edit.
// fullName and companyName are stored in users.json, everything else in profiles.json.
const RULES = {
    employee: {
        fullName: text(100, { required: true }),
        phone,
        location: text(100),
        headline: text(120),
        bio: text(1000),
        skills: textList(30, 40),
        education: text(500),
        experience: text(2000),
        linkedinUrl: link("LinkedIn URL"),
    },
    employer: {
        fullName: text(100, { required: true }),
        companyName: text(120, { required: true }),
        jobTitle: text(100),
        industry: text(80),
        companySize: text(20),
        location: text(100),
        website: link("Website"),
        description: text(2000),
        phone,
    },
};

// Fields that belong to the account in users.json instead of profiles.json.
const USER_FIELDS = ["fullName", "companyName"];

// Returns { errors, clean }.
// errors is empty when everything is valid; clean holds the trimmed values that were sent.
// current holds the saved values, so required fields don't need to be sent every time.
function validateProfileUpdate(role, body, current = {}) {
    const rules = RULES[role];

    if (!rules) {
        return { errors: { role: "Unknown account type." }, clean: {} };
    }
    if (!body || typeof body !== "object" || Array.isArray(body)) {
        return { errors: { body: "Please send the profile as a JSON object." }, clean: {} };
    }

    const errors = {};
    const clean = {};

    // Refuse any field that is not editable (email, role, passwordHash, id...).
    for (const field of Object.keys(body)) {
        if (!rules[field]) {
            errors[field] = `${field} cannot be edited.`;
        }
    }

    for (const [field, check] of Object.entries(rules)) {
        const wasSent = Object.prototype.hasOwnProperty.call(body, field);
        const value = wasSent ? body[field] : current[field];
        const error = check(value, field);

        if (error) {
            errors[field] = error;
        } else if (wasSent) {
            if (Array.isArray(value)) {
                clean[field] = [...new Set(value.map((item) => item.trim()))];
            } else if (typeof value === "string") {
                clean[field] = value.trim();
            } else {
                clean[field] = value;
            }
        }
    }

    return { errors, clean };
}

module.exports = { validateProfileUpdate, USER_FIELDS };