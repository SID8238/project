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

async function transferMoney(sendUserId, recipientEmail, amount)
{
    const client = await pool.connect();

    try{
        await client.query("BEGIN");
        const accountsResult = await client.query(
            `SELECT 
            a.id AS account_id,
            a.user_id,
            a.balance,
            a.currency,
            u.email
            FROM accounts a
            JOIN users u on u.id = a.user_id
            WHERE a.user_id = $1
                OR LOWER(u.email) $2
            ORDER BY a.id
            FOR UPDATE OF a`,
            [sendUserId, recipientEmail]
        );

        const sender = accountsResult.rows.find(
            account => account.user_id === sendUserId
        );

        const recipient = accountsResult.rows.find(
            account => account.email.toLowerCase() === recipientEmail
        );

        if(!sender) {
            const error = new Error("Sender wallet not found");
            error.statusCode = 404;
            throw error;
        }

        if(!recipient) {
            const error = new Error("Recipient not found");
            error.statusCode = 404;
            throw error;
        }

        if(sender.user_id === recipient.user_id) {
            const error = new Error("Cannot transfer money to yourself");
            error.statusCode = 400;
            throw error;
        }

        if(sender.currency !== recipient.currency) {
            const error = new Error("Wallet currencies do not match");
            error.statusCode = 400;
            throw error;
        }

        if(Number(sender.balance) < amount) {
            const error = new Error("Insufficient wallet balance");
            error.statusCode = 400;
            throw error;
        }

        await client.query(
            `UPDATE accounts 
            SET balance = balance - $1
            WHERE id = $2`,
            [amount, sender.account_id]
        );

        await client.query(
            `UPDATE accounts
            SET balance = balance + $1
            WHERE id = $2`,
            [amount, recipient.account_id]
        );

        const debitResult = await client.query(
            `INSERT INTO wallet_transactions
            (account_id, type, amount, status)
            VALUES ($1, 'DEBIT', $2, 'COMPLETED')
            RETURNING id, type, amount, status, created_at`,
            [sender.account_id, amount]
        );

        const creditResult = await client.query(
            `INSERT INTO wallet_transactions
                (account_id, type, amount, status)
                VALUES ($1, 'CREDIT', $2, 'COMPLETED')
                RETURNING id, type, amount, status, created_at`,
                [recipient.account_id, amount]
        );

        await client.query("COMMIT");

        return {
            debit: debitResult.rows[0],
            credit: creditResult.rows[0]
        };
    }
    catch(error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
}

module.exports = { getWalletBalance, addMoney, getTransactions };