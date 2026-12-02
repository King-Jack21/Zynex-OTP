import { put } from "@vercel/blob";

/**
 * Uploads a payment proof image to Vercel Blob (public access).
 * Returns the public URL stored on the topup record.
 */
export async function uploadProof(filename: string, body: Blob | ArrayBuffer | Buffer): Promise<string> {
  const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, "-").slice(0, 80) || "proof.png";
  const blob = await put(`proofs/${Date.now()}-${safeName}`, body, {
    access: "public",
    token: process.env.BLOB_READ_WRITE_TOKEN,
    addRandomSuffix: true,
  });
  return blob.url;
}
