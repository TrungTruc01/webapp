import express from 'express';
import { Request, Response } from 'express';
import multer from 'multer';
import { verifyFirebaseAuth, FirebaseUserRequest } from '../middlewares/firebaseAuth';
import cloudinary from '../utils/cloudinary';

const router = express.Router();

// Configure multer for memory storage
const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 } // 50MB max
});

/**
 * Delete file from Cloudinary
 * Requires authentication and proper permissions
 */
router.post('/delete', verifyFirebaseAuth, async (req: FirebaseUserRequest, res: Response) => {
  try {
    const { publicId } = req.body;
    
    if (!publicId) {
      return res.status(400).json({ 
        success: false, 
        message: 'Missing publicId parameter' 
      });
    }

    // Delete from Cloudinary
    const result = await cloudinary.uploader.destroy(publicId, {
      resource_type: 'auto' // auto-detect image or video
    });

    if (result.result === 'ok' || result.result === 'not found') {
      return res.json({ 
        success: true, 
        message: 'File deleted successfully',
        result: result.result
      });
    } else {
      return res.status(500).json({ 
        success: false, 
        message: 'Failed to delete file',
        result: result.result
      });
    }
  } catch (error) {
    console.error('Error deleting from Cloudinary:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Internal server error',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * Upload file to Cloudinary via backend
 * This is more secure and doesn't require upload preset
 */
router.post('/upload', verifyFirebaseAuth, upload.single('file'), async (req: FirebaseUserRequest, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({ 
        success: false, 
        message: 'No file provided' 
      });
    }

    const {
      folder = 'tzone_uploads',
      resourceType = 'auto',
      publicId,
      overwrite = 'true',
      transformation,
      tags
    } = req.body;

    // Convert file buffer to data URI for Cloudinary
    const fileBase64 = `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`;

    // Prepare upload options
    const uploadOptions: any = {
      folder: folder,
      resource_type: resourceType === 'auto' ? 'auto' : resourceType,
      overwrite: overwrite === 'true',
    };

    if (publicId) {
      uploadOptions.public_id = publicId;
    }

    if (transformation) {
      // Transformation can be passed as string or JSON
      try {
        const transObj = typeof transformation === 'string' ? JSON.parse(transformation) : transformation;
        uploadOptions.transformation = Array.isArray(transObj) ? transObj : [transObj];
      } catch {
        // If parsing fails, use as string
        uploadOptions.transformation = transformation;
      }
    }

    if (tags) {
      uploadOptions.tags = Array.isArray(tags) ? tags : tags.split(',');
    }

    // Upload to Cloudinary
    const result = await cloudinary.uploader.upload(fileBase64, uploadOptions);

    res.json({
      success: true,
      public_id: result.public_id,
      secure_url: result.secure_url,
      url: result.url,
      format: result.format,
      width: result.width,
      height: result.height,
      bytes: result.bytes,
      duration: result.duration,
      resource_type: result.resource_type
    });
  } catch (error) {
    console.error('Error uploading to Cloudinary:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    const errorDetails = error instanceof Error ? error.stack : String(error);
    
    // Log full error details for debugging
    console.error('Full error details:', errorDetails);
    
    res.status(500).json({ 
      success: false, 
      message: errorMessage || 'Internal server error',
      error: errorMessage
    });
  }
});

/**
 * Upload from remote URL directly to Cloudinary
 * Useful for piping external media (e.g. YouTube audio) without downloading in frontend
 */
router.post('/upload-remote', verifyFirebaseAuth, async (req: FirebaseUserRequest, res: Response) => {
  try {
    const {
      sourceUrl,
      folder = 'tzone_uploads',
      resourceType = 'auto',
      publicId,
      overwrite = true,
      transformation,
      tags
    } = req.body || {};

    if (!sourceUrl || typeof sourceUrl !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Missing sourceUrl parameter'
      });
    }

    const uploadOptions: Record<string, any> = {
      folder,
      resource_type: resourceType === 'auto' ? 'auto' : resourceType,
      overwrite: typeof overwrite === 'string'
        ? overwrite.toLowerCase() !== 'false'
        : Boolean(overwrite)
    };

    if (publicId) {
      uploadOptions.public_id = publicId;
    }

    if (transformation) {
      try {
        const parsed = typeof transformation === 'string' ? JSON.parse(transformation) : transformation;
        uploadOptions.transformation = Array.isArray(parsed) ? parsed : [parsed];
      } catch {
        uploadOptions.transformation = transformation;
      }
    }

    if (tags) {
      if (Array.isArray(tags)) {
        uploadOptions.tags = tags;
      } else if (typeof tags === 'string') {
        uploadOptions.tags = tags.split(',').map((tag) => tag.trim()).filter(Boolean);
      }
    }

    const result = await cloudinary.uploader.upload(sourceUrl, uploadOptions);

    res.json({
      success: true,
      public_id: result.public_id,
      secure_url: result.secure_url,
      url: result.url,
      format: result.format,
      width: result.width,
      height: result.height,
      bytes: result.bytes,
      duration: result.duration,
      resource_type: result.resource_type
    });
  } catch (error) {
    console.error('Error uploading remote media to Cloudinary:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({
      success: false,
      message: errorMessage || 'Internal server error',
      error: errorMessage
    });
  }
});

/**
 * Get Cloudinary upload signature for secure uploads (optional)
 */
router.post('/signature', verifyFirebaseAuth, async (req: FirebaseUserRequest, res: Response) => {
  try {
    const { timestamp, folder, publicId } = req.body;
    
    const params: Record<string, any> = {};
    if (folder) params.folder = folder;
    if (publicId) params.public_id = publicId;
    
    const signature = cloudinary.utils.api_sign_request(
      { ...params, timestamp },
      process.env.CLOUDINARY_API_SECRET || ''
    );

    res.json({
      signature,
      timestamp,
      cloudName: process.env.CLOUDINARY_CLOUD_NAME || 'dkzirn7jd',
      apiKey: process.env.CLOUDINARY_API_KEY || ''
    });
  } catch (error) {
    console.error('Error generating signature:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Internal server error',
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;

