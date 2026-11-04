const mongoose = require("mongoose");

const accountSchema = new mongoose.Schema({
    userId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"user",
        required:true,
        index:true
    },
    accountNumber:{
        type:String,
        required:[true,"Account number is required"],
        unique:true
    },
    balance:{
        type:Number,
        required:true,
        default:0,
        min:[0,"Balance must not be negative"],
        validate:{
            validator:Number.isInteger,
            message:"Balance must be an Integer"
        }
    },
    status:{
        type:String,
        enum:["Active","Frozen","Closed"],
        default:"Active"
    },
    currency:{
        type:String,
        default:"INR"
    }


},
{
    timestamps: true
});

const accountModel = mongoose.model("account",accountSchema);

module.exports=accountModel;