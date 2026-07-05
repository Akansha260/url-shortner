import mongoose from "mongoose";

const urlSchema = new mongoose.Schema(
    {
    shortCode: {type:String, required:true, unique:true},
    longUrl: {type:String, required:true},
    clicks: {type:Number, default:0},
    },
    {timestamps: true}
);

export default mongoose.model("url",urlSchema);
