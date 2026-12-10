const express = require("express");
const users = require("./model/user.model");
const { redisClient, connectRedis } = require("./config/redisClient");

const app = express();
const PORT = 5000;

// Middleware
app.use(express.json());

// Home route
app.get("/", (req, res) => {
    res.send(" Server is Running!");
});

// Get all users
app.get("/api/users", async (req, res) => {
    try {
        // 1. Check Redis cache
        const cachedUsers = await redisClient.get("users:all");

        if (cachedUsers) {
            console.log("CACHE HIT: Getting users from Redis");

            return res.status(200).json({
                success: true,
                source: "Redis Cache",
                data: JSON.parse(cachedUsers)
            });
        }

        // 2. Cache MISS: Get data from original source
        console.log("CACHE MISS: Getting users from source");

        const allUsers = users;

        // 3. Store data in Redis for 60 seconds
        await redisClient.set(
            "users:all",
            JSON.stringify(allUsers),
            { EX: 60 }
        );

        // 4. Return response
        res.status(200).json({
            success: true,
            source: "Original Data",
            data: allUsers
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
})

// Get user by ID
app.get("/api/users/:id", async (req, res) => {
    try {
        const userId = Number(req.params.id);

        // 1. Create unique cache key
        const cacheKey = `users:${userId}`;

        // 2. Check Redis
        const cachedUser = await redisClient.get(cacheKey);

        if (cachedUser) {
            console.log("CACHE HIT: User found in Redis");

            return res.status(200).json({
                success: true,
                source: "Redis Cache",
                data: JSON.parse(cachedUser)
            });
        }

        // 3. Cache MISS: Find user in original data
        console.log("CACHE MISS: Searching original data");

        const user = users.find((u) => u.id === userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        // 4. Save user in Redis for 60 seconds
        await redisClient.set(
            cacheKey,
            JSON.stringify(user),
            { EX: 60 }
        );

        res.status(200).json({
            success: true,
            source: "Original Data",
            data: user
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});


// Start server
app.listen(PORT, () => {
    connectRedis();
    console.log(`Server running at http://localhost:${PORT}`);
});
