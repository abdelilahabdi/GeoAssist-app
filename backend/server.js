const express = require("express") ;

const app = express() ;

app.get("/", (req,res) => {
    res.json({ message : "welcome en GeoAssist"});
}) ;

app.listen(3000 , () => {
    console.log("GeoAssist is running on port 3000");
})