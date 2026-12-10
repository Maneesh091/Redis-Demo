const { createClient } =require("redis");

//createClient() makes a redis client
//localhost tells that redis is running on the port 
//6379 is the redis port
//redisClinet.connect() establishes a actual network connection from redis server 

const redisClient = createClient({
    url: "redis://localhost:6379"
});

redisClient.on("error", (err) => {
    console.error("Redis Error:", err);
});

const connectRedis = async () => {
    await redisClient.connect();
    console.log("Redis connected successfully!");
};

module.exports = { redisClient, connectRedis };