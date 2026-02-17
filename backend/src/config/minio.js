import { Client } from 'minio';
import dotenv from 'dotenv';

dotenv.config();

const minioClient = new Client({
  endPoint: process.env.MINIO_ENDPOINT || 'localhost',
  port: parseInt(process.env.MINIO_PORT) || 9000,
  useSSL: process.env.MINIO_USE_SSL === 'true',
  accessKey: process.env.MINIO_ACCESS_KEY || 'minioadmin',
  secretKey: process.env.MINIO_SECRET_KEY || 'minioadmin',
});

const BUCKET_NAME = process.env.MINIO_BUCKET || 'securechat';

export async function initMinio() {
  try {
    const exists = await minioClient.bucketExists(BUCKET_NAME);
    
    if (!exists) {
      await minioClient.makeBucket(BUCKET_NAME, 'us-east-1');
      console.log(`✅ MinIO bucket '${BUCKET_NAME}' created`);
    } else {
      console.log(`✅ MinIO bucket '${BUCKET_NAME}' already exists`);
    }
  } catch (error) {
    console.error('❌ Error initializing MinIO:', error);
    throw error;
  }
}

export const minioHelpers = {
  async uploadFile(fileName, filePath, metadata = {}) {
    try {
      await minioClient.fPutObject(BUCKET_NAME, fileName, filePath, metadata);
      return fileName;
    } catch (error) {
      console.error('Error uploading file to MinIO:', error);
      throw error;
    }
  },

  async uploadBuffer(fileName, buffer, size, metadata = {}) {
    try {
      await minioClient.putObject(BUCKET_NAME, fileName, buffer, size, metadata);
      return fileName;
    } catch (error) {
      console.error('Error uploading buffer to MinIO:', error);
      throw error;
    }
  },

  async getFileUrl(fileName, expiry = 7 * 24 * 60 * 60) {
    try {
      return await minioClient.presignedGetObject(BUCKET_NAME, fileName, expiry);
    } catch (error) {
      console.error('Error getting file URL from MinIO:', error);
      throw error;
    }
  },

  async deleteFile(fileName) {
    try {
      await minioClient.removeObject(BUCKET_NAME, fileName);
    } catch (error) {
      console.error('Error deleting file from MinIO:', error);
      throw error;
    }
  },

  async getFile(fileName) {
    try {
      return await minioClient.getObject(BUCKET_NAME, fileName);
    } catch (error) {
      console.error('Error getting file from MinIO:', error);
      throw error;
    }
  },

  async getFileStream(fileName) {
    try {
      return await minioClient.getObject(BUCKET_NAME, fileName);
    } catch (error) {
      console.error('Error getting file stream from MinIO:', error);
      throw error;
    }
  },
};

export default minioClient;
