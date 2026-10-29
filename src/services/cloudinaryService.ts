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
      // 1. Fetch presigned upload parameters from backend
      let presign: CvPresignUploadResponse;
      try {
        presign = await cvEvaluationService.getPresignUpload();
      } catch {
        return null;
      }

      if (!presign || !presign.configured || !presign.uploadUrl) {
        return null;
      }

      // 2. Prepare multipart payload for direct upload
      const formData = new FormData();
      formData.append("file", file);
      formData.append("api_key", presign.apiKey);
      formData.append("timestamp", String(presign.timestamp));
      formData.append("signature", presign.signature);
      formData.append("folder", presign.folder);

      // 3. Direct POST to storage API endpoint
      const uploadRes = await axios.post(presign.uploadUrl, formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      const secureUrl = uploadRes.data?.secure_url || uploadRes.data?.url;
      if (secureUrl) {
        return secureUrl;
      }

      return null;
    } catch {
      return null;
    }
  },
};
