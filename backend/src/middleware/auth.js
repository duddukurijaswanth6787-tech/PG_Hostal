const { getToken } = require("next-auth/jwt");

const verifyToken = async (req, res, next) => {
    try {
        // getToken automatically parses cookies and Authorization headers
        const token = await getToken({ 
            req: req, 
            secret: process.env.NEXTAUTH_SECRET,
            secureCookie: false, // Set to true if using HTTPS locally or in prod
        });

        if (!token) {
            console.log("Auth Middleware: No token found");
            return res.status(401).json({ error: "Unauthorized" });
        }

        req.user = token; // Attach user info (role, id, etc.) to request
        next();
    } catch (error) {
        console.error("Auth Middleware Error:", error);
        return res.status(401).json({ error: "Unauthorized" });
    }
};

const requireOwner = (req, res, next) => {
    if (!req.user || req.user.role !== "OWNER") {
        return res.status(403).json({ error: "Forbidden: Owner access required" });
    }
    next();
};

module.exports = { verifyToken, requireOwner };
