const express = require("express") ;
const mongoose = require("mongoose") ;
const app = express() ;

app.get("/", (req,res) => {
    res.json({ message : "welcome en GeoAssist"});
}) ;



async function startServer () {
    try {
        await mongoose.connect("mongodb://127.0.0.1:27017/geoassist");
        console.log("MongoDB connected");
    

app.listen(3000 , () => {
    console.log("GeoAssist is running on port 3000");
}) ;
} catch (error) {
    console.log(error.message);
}

}

startServer() ;