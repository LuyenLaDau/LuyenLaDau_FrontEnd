import axios from "axios";
import { cvEvaluationService, type CvPresignUploadResponse } from "./cvEvaluationService";

export interface CloudinaryUploadResult {
  url: string;
  publicId?: string;
  format?: string;
  bytes?: number;
}

/**
 * Service to handle secure direct uploads to Cloudinary using Presigned Signatures.
 * Bypasses backend server bandwidth, uploading directly from browser to Cloudinary CDN.
 */
export const cloudinaryService = {
  /**
   * Upload CV file directly to Cloudinary using backend-generated HMAC signature.
   * If Cloudinary is not configured or in offline/demo mode, falls back gracefully.
   */
  async uploadCv(file: File): Promise<string | null> {
    try {
      // 1. Fetch presigned upload parameters from Spring Boot backend
      let presign: CvPresignUploadResponse;
      try {
        presign = await cvEvaluationService.getPresignUpload();
      } catch (err) {
        console.warn("Could not fetch presigned upload parameters from backend:", err);
        return null;
      }

      if (!presign || !presign.configured || !presign.uploadUrl) {
        console.info(
          "Cloudinary credentials not configured on backend. Skipping direct CDN upload."
        );
        return null;
      }

      // 2. Prepare multipart payload for Cloudinary direct upload
      const formData = new FormData();
      formData.append("file", file);
      formData.append("api_key", presign.apiKey);
      formData.append("timestamp", String(presign.timestamp));
      formData.append("signature", presign.signature);
      formData.append("folder", presign.folder);

      // 3. Direct POST to Cloudinary API endpoint
      const uploadRes = await axios.post(presign.uploadUrl, formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      const secureUrl = uploadRes.data?.secure_url || uploadRes.data?.url;
      if (secureUrl) {
        console.log("Uploaded CV successfully to Cloudinary:", secureUrl);
        return secureUrl;
      }

      return null;
    } catch (error: any) {
      console.error("Cloudinary direct upload failed:", error?.response?.data || error.message);
      return null;
    }
  },
};
