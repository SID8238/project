const express = require("express");
const router = express.Router();

const { getBalance , addFunds} = require("../controllers/wallet.controller");
const { authenticationToken } = require("../middleware/auth.middleware");

router.get("/balance", authenticationToken, getBalance);
router.post("/add-money", authenticationToken, addFunds);

module.exports = router;