import QRCode from "qrcode";
import { json } from "./_shared.js";

export default async () => {
  const upiId = process.env.ZYNX_UPI_ID?.trim();
  const merchantName = process.env.ZYNX_UPI_NAME?.trim() || "ZYNX MC";

  if (!upiId) {
    return json({ configured: false, merchantName });
  }

  const paymentUri = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(merchantName)}&cu=INR`;
  const qrCode = await QRCode.toDataURL(paymentUri, {
    errorCorrectionLevel: "H",
    margin: 1,
    width: 360,
    color: { dark: "#16002e", light: "#ffffff" },
  });

  return json({ configured: true, upiId, merchantName, qrCode });
};
