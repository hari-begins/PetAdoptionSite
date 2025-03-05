const mongoose = require("mongoose");

const PetSchema = new mongoose.Schema({
  name: String,
  age: Number,
  breed: String,
  type: String, // 'cat' or 'dog'
  imageUrl: String
});

const Pet = mongoose.model("Pet", PetSchema);
module.exports = Pet;
