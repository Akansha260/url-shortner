import rateLimit from "express-rate-limit";

export const shortenLimiter = rateLimit({
    windowMs: 60*1000,
    max: 1000,
    message: {error: "Too many links created. Try again in a minute"}
});