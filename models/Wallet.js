import mongoose from "mongoose";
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


export default mongoose.model('Wallet', walletSchema);