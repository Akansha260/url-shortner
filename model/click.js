import mongoose from "mongoose";

const clickSchema = new mongoose.Schema({
    shortCode: {type:String, required:true, index:true},
    ip:String,
    userAgent:String,
    referer:String,
    timestamp: {type:Date, default: Date.now}
})

export default mongoose.model("Click",clickSchema);

