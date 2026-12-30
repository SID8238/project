const express = require("express");
const router = express.Router();

const { getBalance , addFunds, fetchTransactions, transferFunds} = require("../controllers/wallet.controller");
const { authenticationToken } = require("../middleware/auth.middleware");

router.get("/balance", authenticationToken, getBalance);
router.post("/add-money", authenticationToken, addFunds);
router.get("/transactions",authenticationToken,fetchTransactions);
router.post("/transfer",authenticationToken,transferFunds);

module.exports = router;