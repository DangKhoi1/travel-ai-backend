import {
  BadRequestException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v2 as cloudinary, UploadApiResponse } from 'cloudinary';

@Injectable()
export class UploadService {
  private readonly configured: boolean;
  private readonly folder: string;
  constructor(config: ConfigService) {
    const cloudName =
      config.get<string>('CLOUDINARY_CLOUD_NAME') ||
      config.get<string>('CLOUDINARY_NAME');
    this.folder = config.get<string>('CLOUDINARY_FOLDER') || 'travel-ai';
    const apiKey = config.get<string>('CLOUDINARY_API_KEY');
    const apiSecret = config.get<string>('CLOUDINARY_API_SECRET');
    this.configured = !!(cloudName && apiKey && apiSecret);
    if (this.configured)
      cloudinary.config({
        cloud_name: cloudName,
        api_key: apiKey,
        api_secret: apiSecret,
        secure: true,
      });
  }

  async uploadImage(file: Express.Multer.File) {
    const bytes = file.buffer;
    const mime = bytes?.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))
      ? 'image/jpeg'
      : bytes
            ?.subarray(0, 8)
            .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
        ? 'image/png'
        : ['GIF87a', 'GIF89a'].includes(bytes?.subarray(0, 6).toString('ascii'))
          ? 'image/gif'
          : bytes?.subarray(0, 4).toString('ascii') === 'RIFF' &&
              bytes?.subarray(8, 12).toString('ascii') === 'WEBP'
            ? 'image/webp'
            : undefined;
    if (
      !mime ||
      mime !== file.mimetype ||
      !bytes?.length ||
      bytes.length > 5 * 1024 * 1024
    )
      throw new BadRequestException(
        'Chỉ chấp nhận ảnh JPEG, PNG, GIF hoặc WebP tối đa 5 MB.',
      );
    if (!this.configured)
      throw new ServiceUnavailableException(
        'Dịch vụ lưu ảnh Cloudinary chưa được cấu hình.',
      );
    const result = await new Promise<UploadApiResponse>((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: this.folder,
          resource_type: 'image',
          allowed_formats: ['jpg', 'jpeg', 'png', 'gif', 'webp'],
          timeout: 25000,
          transformation: [
            {
              width: 1600,
              height: 1200,
              crop: 'limit',
              quality: 'auto',
              fetch_format: 'auto',
            },
          ],
        },
        (error, response) => {
          if (error) reject(new Error(error.message));
          else if (!response)
            reject(new Error('Cloudinary returned no result'));
          else resolve(response);
        },
      );
      stream.on('error', reject);
      stream.end(file.buffer);
    }).catch(() => {
      throw new ServiceUnavailableException(
        'Không thể tải ảnh lên Cloudinary. Vui lòng thử lại.',
      );
    });
    return {
      EC: 0,
      EM: 'Image uploaded',
      data: {
        url: result.secure_url,
        publicId: result.public_id,
        width: result.width,
        height: result.height,
      },
    };
  }
}
