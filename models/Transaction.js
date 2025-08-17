// models/Transaction.js
import mongoose from "mongoose";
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

export default mongoose.model('Transaction', transactionSchema);