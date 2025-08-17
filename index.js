// index.js
// This is the main file for the application. It sets up the Express server,
// connects to MongoDB, and defines the API routes.

const express = require('express');
const mongoose = require('mongoose');
const bodyParser = require('body-parser');

// Import Mongoose Models
//const Wallet = require('./models/Wallet');
//const Transaction = require('./models/Transaction');

const app = express();
const port = process.env.PORT || 3000;

// Middleware
app.use(bodyParser.json());

// --- Database Connection ---
// Replace with your MongoDB connection string.
// Make sure your MongoDB server is running.
const dbURI = 'mongodb+srv://sahasumalya6:5z6W52TIdaRgMPmc@cluster0.xurtjge.mongodb.net/bank?retryWrites=true&w=majority&appName=Cluster0';

mongoose.connect(dbURI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
})
    .then(() => console.log('MongoDB connected successfully.'))
    .catch(err => console.error('MongoDB connection error:', err));


// --- API Endpoints ---

// Wallet Schema
const walletSchema = new mongoose.Schema({
    balance: {
        type: Number,
        required: true,
        // Custom setter to round to 4 decimal places
        set: v => Number(v.toFixed(4))
    },
    name: {
        type: String,
        required: true,
        trim: true
    },
    date: {
        type: Date,
        default: Date.now
    }
});

const Wallet = mongoose.model('Wallet', walletSchema);

// Transaction Schema
const transactionSchema = new mongoose.Schema({
    walletId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Wallet',
        required: true
    },
    amount: {
        type: Number,
        required: true,
        set: v => Number(v.toFixed(4))
    },
    balance: {
        type: Number,
        required: true,
        set: v => Number(v.toFixed(4))
    },
    description: {
        type: String,
        required: true,
        trim: true
    },
    date: {
        type: Date,
        default: Date.now
    },
    type: {
        type: String,
        enum: ['CREDIT', 'DEBIT'],
        required: true
    }
});

const Transaction = mongoose.model('Transaction', transactionSchema);

/**
 * @route   POST /setup
 * @desc    Initialize a new wallet
 * @access  Public
 */
app.post('/setup', async (req, res) => {
    try {
        const { balance, name } = req.body;

        // Validate input
        if (typeof balance !== 'number' || typeof name !== 'string' || name.trim() === '') {
            return res.status(400).json({ error: 'Invalid input. Balance must be a number and name must be a non-empty string.' });
        }

        // Ensure balance precision is up to 4 decimal points
        const roundedBalance = Number(balance.toFixed(4));

        // Create a new wallet
        const newWallet = new Wallet({
            balance: roundedBalance,
            name,
        });

        const savedWallet = await newWallet.save();

        // Create an initial transaction for the setup
        const initialTransaction = new Transaction({
            walletId: savedWallet._id,
            amount: roundedBalance,
            balance: roundedBalance,
            description: 'Setup',
            type: 'CREDIT',
        });

        const savedTransaction = await initialTransaction.save();

        res.status(200).json({
            id: savedWallet._id,
            balance: savedWallet.balance,
            transactionId: savedTransaction._id,
            name: savedWallet.name,
            date: savedWallet.date,
        });

    } catch (error) {
        console.error('Error setting up wallet:', error);
        res.status(500).json({ error: 'An internal server error occurred.' });
    }
});


/**
 * @route   POST /transact/:walletId
 * @desc    Credit or Debit amount to a wallet
 * @access  Public
 */
app.post('/transact/:walletId', async (req, res) => {
    try {
        const { walletId } = req.params;
        const { amount, description } = req.body;

        // Validate input
        if (typeof amount !== 'number' || typeof description !== 'string' || description.trim() === '') {
            return res.status(400).json({ error: 'Invalid input. Amount must be a number and description must be a non-empty string.' });
        }

        if (!mongoose.Types.ObjectId.isValid(walletId)) {
            return res.status(400).json({ error: 'Invalid wallet ID format.' });
        }

        const wallet = await Wallet.findById(walletId);

        if (!wallet) {
            return res.status(404).json({ error: 'Wallet not found.' });
        }

        // Ensure amount precision is up to 4 decimal points
        const transactionAmount = Number(amount.toFixed(4));

        const newBalance = wallet.balance + transactionAmount;

        // Ensure balance precision is up to 4 decimal points
        wallet.balance = Number(newBalance.toFixed(4));

        const updatedWallet = await wallet.save();

        const transactionType = transactionAmount >= 0 ? 'CREDIT' : 'DEBIT';

        const newTransaction = new Transaction({
            walletId: updatedWallet._id,
            amount: transactionAmount,
            balance: updatedWallet.balance,
            description,
            type: transactionType,
        });

        const savedTransaction = await newTransaction.save();

        res.status(200).json({
            balance: updatedWallet.balance,
            transactionId: savedTransaction._id,
        });

    } catch (error) {
        console.error('Error processing transaction:', error);
        res.status(500).json({ error: 'An internal server error occurred.' });
    }
});


/**
 * @route   GET /transactions
 * @desc    Fetch transactions for a wallet
 * @access  Public
 */
app.get('/wallets/transactions', async (req, res) => {
    try {
        const { walletId, skip = 0, limit = 10 } = req.query;

        if (!walletId) {
            return res.status(400).json({ error: 'walletId is a required query parameter.' });
        }

        if (!mongoose.Types.ObjectId.isValid(walletId)) {
            return res.status(400).json({ error: 'Invalid wallet ID format.' });
        }

        const transactions = await Transaction.find({ walletId })
            .sort({ date: -1 }) // Sort by date descending
            .skip(parseInt(skip))
            .limit(parseInt(limit));

        res.status(200).json(transactions);

    } catch (error) {
        console.error('Error fetching transactions:', error);
        res.status(500).json({ error: 'An internal server error occurred.' });
    }
});

/**
 * @route   GET /wallet/:id
 * @desc    Get wallet details
 * @access  Public
 */
app.get('/wallets/:id', async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ error: 'Invalid wallet ID format.' });
        }

        const wallet = await Wallet.findById(id);

        if (!wallet) {
            return res.status(404).json({ error: 'Wallet not found.' });
        }

        res.status(200).json({
            id: wallet._id,
            balance: wallet.balance,
            name: wallet.name,
            date: wallet.date,
        });

    } catch (error) {
        console.error('Error fetching wallet details:', error);
        res.status(500).json({ error: 'An internal server error occurred.' });
    }
});


// Start the server
app.listen(port, () => {
    console.log(`Server is running on http://localhost:${port}`);
});