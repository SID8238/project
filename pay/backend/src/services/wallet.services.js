const pool = require("../config/db");

async function getWalletBalance(userId) {
    const result = await pool.query(
        `SELECT id, balance, currency
        FROM accounts
        WHERE user_id = $1`,
        [userId]
    );

    if(result.rows.length === 0) {
        const error = new Error("Wallet not found");
        error.statusCode = 404;
        throw error;
    }

    return result.rows[0];
}

async function addMoney(userId, amount) {
    const client = await pool.connect();

    try{
        await client.query("BEGIN");

        const accountResult = await client.query(
            `SELECT id
            FROM accounts
            WHERE user_id = $1
            FOR UPDATE`,
            [userId]
        );

        if(accountResult.rows.length === 0){
            const error = new Error("Wallet not found");
            error.statusCode = 404;
            throw error;
        }

        const accountId = accountResult.rows[0].id;

        const balanceResult = await client.query(
            `UPDATE accounts 
            SET balance = balance + $1
            WHERE id = $2
            RETURNING id,balance,currency`,
            [amount, accountId]
        );

        const transactionResult = await client.query(
            `INSERT INTO wallet_transactions
            (account_id, type, amount, status)
            VALUES ($1, 'CREDIT' , $2 , 'COMPLETED')
            RETURNING id, type, amount, status,created_at`,
            [accountId, amount]
        );

        await client.query("COMMIT");

        return {
            wallet: balanceResult.rows[0],
            transaction: transactionResult.rows[0]
        };
    }catch(error) {
        await client.query("ROLLBACK");
        throw error;
    } finally { 
        client.release();
    }
}

async function getTransactions(userId)
{
    const result = await pool.query(
        `SELECT
        wt.id,
        wt.type,
        wt.amount,
        wt.status,
        wt.created_At
        FROM wallet_transactions wt
        JOIN accounts a ON wt.account_id = a.id
        WHERE a.user_id = $1
        ORDER BY wt.created_at DESC`,
        [userId]
    );

    return result.rows;
}

module.exports = { getWalletBalance, addMoney, getTransactions };