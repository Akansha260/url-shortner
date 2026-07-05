import express from "express";
import mongoose from "mongoose";
const app = express();
import "dotenv/config";
import { nanoid } from "nanoid";
import url from "./model/url.js";
import Click from "./model/click.js";
import Redis from "ioredis";
const redis = new Redis();
import rateLimit from "express-rate-limit";
import { shortenLimiter } from "./middleware/rateLimiter.js";


app.use(express.json());
app.get("/health",function(req,res){
    res.json("All ok");
})

mongoose.connect(process.env.MONGO_URL)
    .then(()=>{
        console.log("DB connected");
        app.listen(3000);
    })
    .catch((err)=>{
        console.log("DB connection falied",err);
    })

app.post("/shorten", shortenLimiter, async function(req,res){
    const { longUrl } = req.body;
    if(!longUrl){
        return res.status(400).json({
            error: "longurl required"
        })
    }
    const shortCode = nanoid(6);
    const Url = await url.create({ shortCode, longUrl });
    res.status(201).json({
        shortCode,
        shortUrl: `http://localhost:3000/${shortCode}`
    })
})

app.get("/:shortCode",async function(req,res){
    const { shortCode } = req.params;

    let longUrl = await redis.get(`url:${ shortCode }`)
    if(longUrl){
        console.log("CHACHE HIT");
    }
    else{
        console.log("CHACHE MISS");
        const Url = await url.findOne({ shortCode });
        if(!Url){
            return res.status(404).json({
                message: "Url not found"
            })
        }
        longUrl = Url.longUrl;
        await redis.set(`url:${ shortCode }`,longUrl,"EX",3600);
    }
    res.redirect(302,longUrl);   

    url.updateOne({ shortCode },{ $inc: { clicks:1 }})
        .catch((err)=> console.log("Click update failed",err));

    Click.create({
        shortCode,
        ip: req.ip,
        userAgent: req.headers["user-agent"],
        referer: req.headers["referer"] || 'direct',
    })
    .catch((err)=> console.error("Click log failed",err));
})

app.get("/analytics/:shortCode",async function(req,res){
    const { shortCode } = req.params;

    const Url = await url.findOne({ shortCode });
    if(!Url){
        return res.status(404).json({
            error: "Url not found"
        })
    }

    const clicksPerDay = await Click.aggregate([
        { $match: { shortCode }},
        {
            $group: {
                _id: { $dateToString: { format: "%Y-%m-%d", date: "$timestamp" } },
                count: { $sum: 1}
            }
        },
        { $sort: { _id: 1 }}
    ]);

    res.json({
        shortCode,
        totalClicks: Url.clicks,
        clicksPerDay
    });
});