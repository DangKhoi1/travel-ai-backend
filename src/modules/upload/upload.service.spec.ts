import {
  BadRequestException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v2 as cloudinary, UploadResponseCallback } from 'cloudinary';
import { UploadService } from './upload.service';

jest.mock('cloudinary', () => ({
  v2: { config: jest.fn(), uploader: { upload_stream: jest.fn() } },
}));

describe('Cloudinary image uploads', () => {
  const file = {
    buffer: Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    mimetype: 'image/png',
  } as Express.Multer.File;
  const config = {
    CLOUDINARY_NAME: 'test-cloud',
    CLOUDINARY_API_KEY: 'test-key',
    CLOUDINARY_API_SECRET: 'test-secret',
    CLOUDINARY_FOLDER: 'travel-test',
  };

  beforeEach(() => jest.clearAllMocks());

  it('supports ChillFlix configuration and returns the secure asset metadata', async () => {
    const end = jest.fn();
    const upload = jest.mocked(cloudinary.uploader.upload_stream);
    upload.mockImplementation(
      (_options: unknown, callback?: UploadResponseCallback) => {
        callback?.(undefined, {
          secure_url: 'https://res.cloudinary.com/test/image.png',
          public_id: 'travel-test/id',
          width: 10,
          height: 20,
        } as never);
        return { end, on: jest.fn() } as never;
      },
    );
    const result = await new UploadService(
      new ConfigService(config),
    ).uploadImage(file);
    expect(cloudinary.config).toHaveBeenCalledWith(
      expect.objectContaining({ cloud_name: 'test-cloud', secure: true }),
    );
    expect(upload).toHaveBeenCalledWith(
      expect.objectContaining({
        folder: 'travel-test',
        resource_type: 'image',
      }),
      expect.any(Function),
    );
    expect(end).toHaveBeenCalledWith(file.buffer);
    expect(result.data.publicId).toBe('travel-test/id');
    expect(result.data.url).toMatch(/^https:/);
  });

  it('rejects fake image content and oversized files before uploading', async () => {
    const service = new UploadService(new ConfigService(config));
    await expect(
      service.uploadImage({ ...file, buffer: Buffer.from('<svg/>') }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.uploadImage({
        ...file,
        buffer: Buffer.concat([file.buffer, Buffer.alloc(5 * 1024 * 1024)]),
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(cloudinary.uploader.upload_stream).not.toHaveBeenCalled();
  });

  it('reports unavailable storage without exposing provider errors', async () => {
    await expect(
      new UploadService(new ConfigService({})).uploadImage(file),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
    jest
      .mocked(cloudinary.uploader.upload_stream)
      .mockImplementation(
        (_options: unknown, callback?: UploadResponseCallback) => {
          callback?.(
            { message: 'private provider details' } as never,
            undefined,
          );
          return { end: jest.fn(), on: jest.fn() } as never;
        },
      );
    await expect(
      new UploadService(new ConfigService(config)).uploadImage(file),
    ).rejects.toThrow('Không thể tải ảnh lên Cloudinary');
  });
});
