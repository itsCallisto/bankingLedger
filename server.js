require("dotenv").config()
const app = require("./src/app");
const connectDB = require("./src/config/db")
connectDB()
app.listen(3000,()=>{
    console.log("Connected to Port 3000 successfully")
})
