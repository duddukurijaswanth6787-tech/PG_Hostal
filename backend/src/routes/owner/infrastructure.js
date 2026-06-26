const express = require("express");
const router = express.Router();
const { PrismaClient } = require("@prisma/client");
const { verifyToken, requireOwner } = require("../../middleware/auth");

const prisma = new PrismaClient();

// Apply authentication and role blocks to all routes in this router
router.use(verifyToken);
router.use(requireOwner);

router.get("/", async (req, res) => {
    try {
        const infrastructure = await prisma.floor.findMany({
            orderBy: {
                number: "asc",
            },
            include: {
                rooms: {
                    orderBy: {
                        number: "asc"
                    },
                    include: {
                        beds: {
                            orderBy: {
                                number: "asc"
                            },
                            include: {
                                bookings: {
                                    where: {
                                        status: "APPROVED"
                                    },
                                    take: 1,
                                    orderBy: {
                                        createdAt: 'desc'
                                    },
                                    include: {
                                        user: {
                                            include: {
                                                profile: true
                                            }
                                        }
                                    }
                                }
                            }
                        },
                    },
                },
            },
        });

        return res.json(infrastructure);
    } catch (error) {
        console.error("Fetch Infrastructure Error:", error);
        return res.status(500).json({ error: "Internal Server Error" });
    }
});

module.exports = router;
