const mongoose = require("mongoose");

const secteurSchema = new mongoose.Schema({
    code: {type : String , 
        required: true ,
        trim: true ,
        uppercase: true ,
        unique : true
    },

    libelle: {type : String,
        required: true,
        trim: true
    },

    actif : {type : Boolean ,
        required: true,
        default: true 
    }
});

module.exports = mongoose.model("Secteur" , secteurSchema) ;