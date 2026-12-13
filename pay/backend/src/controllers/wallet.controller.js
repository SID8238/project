const { getWalletBalance, addMoney, getTransactions } = require("../services/wallet.services");

async function getBalance(req, res) {
    try{
        const userId = req.user.userId;

        const wallet = await getWalletBalance(userId);

        return res.status(200).json({
            success: true,
            message: "Wallet balance fetched successfully",
            wallet
        });
    }
    catch (error) {
        if(error.statusCode === 404)
        {
            return res.status(404).json({
                success: false,
                message: error.message
            });
        }

        console.error("Wallet error:",error);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
}

async function addFunds(req, res) {
    try {
        const { amount } = req.body;

        if(
            typeof amount !== "number" ||
            !Number.isFinite(amount) || 
            amount <=0 ||
            Math.round(amount * 100) !== amount *100
        ){
            return res.status(400).json({
                success: false,
                message: "Amount must be a positive number with up to 2 decimal places"
            });
        }

        const userId = req.user.userId;

        const result = await addMoney(userId, amount);

        return res.status(200).json({
            success: true,
            message: "Money added successfully",
            ...result
        });
    } catch(error){
        if(error.statusCode === 404) {
            return res.status(404).json({
                success: false,
                message: error.message
            });
        }

        console.error("Add money error:",error);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
}

async function fetchTransactions(req, res) {
    try{
        const userId = req.user.userId;

        const transactions = await getTransactions(userId);

        return res.status(200).json({
            suucess: true,
            count: transactions.length,
            transactions
        });
    } catch(error) {
        console.error("Transactions history error: ",error);

        return res.status(500).json({
            success: false,
            message: "Could not fetch transaction history"
        });
    }
}

module.exports = { getBalance, addFunds, fetchTransactions};