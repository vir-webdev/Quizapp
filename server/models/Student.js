import mongoose from "mongoose";

const studentscema = mongoose.Schema({
    name:String,
    email:String,
    age:String
})

const students = mongoose.model("students",studentscema);

export default students;