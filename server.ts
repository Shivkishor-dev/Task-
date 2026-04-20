import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import cors from "cors";
import dotenv from "dotenv";
import axios from "axios";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());
  app.use(cors());

  // --- API Routes ---

  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // --- Cashfree / PhonePe / UPI Payout Logic ---
  app.post("/api/payout", async (req, res) => {
    const { amount, upiId, userId } = req.body;

    // Check for Cashfree Config
    const isCashfreeEnabled = !!process.env.CASHFREE_CLIENT_ID;
    
    if (isCashfreeEnabled) {
      try {
        console.log(`Initiating Cashfree payout for ₹${amount} to ${upiId}`);
        
        // Real Cashfree Payouts API Integration
        // Note: Make sure to use the correct endpoint (PROD or TEST)
        const isProd = process.env.NODE_ENV === 'production';
        const baseUrl = isProd ? 'https://payout-api.cashfree.com' : 'https://payout-gamma.cashfree.com';
        
        const response = await axios.post(`${baseUrl}/payout/v1/directTransfer`, {
          beneficiaryId: userId.replace(/[^a-zA-Z0-9]/g, ''), // Clean ID
          amount: amount.toString(),
          transferId: `trans_${Date.now()}`,
          transferMode: 'upi',
          upiId: upiId
        }, {
          headers: {
            'X-Client-Id': process.env.CASHFREE_CLIENT_ID,
            'X-Client-Secret': process.env.CASHFREE_CLIENT_SECRET,
            'Content-Type': 'application/json'
          }
        });
        
        if (response.data.status === 'SUCCESS' || response.data.status === 'PENDING') {
          return res.json({ 
            success: true, 
            message: "Payout initiated via Cashfree.",
            payout_id: response.data.referenceId || "cf_" + Math.random().toString(36).substring(7)
          });
        } else {
          throw new Error(response.data.message || "Cashfree transfer rejected.");
        }
      } catch (error: any) {
        console.error("Cashfree Error:", error.response?.data || error.message);
        const detail = error.response?.data?.message || error.message;
        return res.status(500).json({ error: `Cashfree processing failed: ${detail}` });
      }
    }

    // Default to Manual / UPI QR Mode
    // Generate a UPI Deep link for the Admin to pay the user
    // Format: upi://pay?pa=upiId&pn=Name&am=amount&cu=INR
    const upiLink = `upi://pay?pa=${upiId}&pn=User&am=${amount}&cu=INR`;
    
    console.log(`Manual mode: Created UPI link for ${upiId} - ₹${amount}`);
    
    res.json({ 
      success: true, 
      message: "Withdrawal request recorded. Admin will pay via UPI QR.",
      upi_link: upiLink,
      mode: 'manual'
    });
  });

  // --- Vite Middleware ---
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
