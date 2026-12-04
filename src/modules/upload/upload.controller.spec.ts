import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';
import { JwtAuthGuard } from '../../guards/jwt-auth.guard';
import { UploadController } from './upload.controller';
import { UploadService } from './upload.service';

describe('Image upload HTTP boundary', () => {
  let app: INestApplication<App>;
  const uploadImage = jest.fn().mockResolvedValue({
    EC: 0,
    data: { url: 'https://res.cloudinary.com/test/image.png' },
  });

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [UploadController],
      providers: [{ provide: UploadService, useValue: { uploadImage } }],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .compile();
    app = module.createNestApplication();
    await app.init();
  });
  afterAll(async () => {
    await app.close();
  });
  beforeEach(() => uploadImage.mockClear());

  it('passes multipart file bytes to Cloudinary without disk storage', async () => {
    const bytes = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
    await request(app.getHttpServer())
      .post('/uploads/image')
      .attach('file', bytes, {
        filename: 'avatar.png',
        contentType: 'image/png',
      })
      .expect(201);
    expect(uploadImage).toHaveBeenCalledWith(
      expect.objectContaining({ buffer: bytes, mimetype: 'image/png' }),
    );
  });

  it('rejects missing files and files exceeding 5 MB', async () => {
    await request(app.getHttpServer()).post('/uploads/image').expect(400);
    await request(app.getHttpServer())
      .post('/uploads/image')
      .attach('file', Buffer.alloc(5 * 1024 * 1024 + 1), 'large.png')
      .expect(413);
    expect(uploadImage).not.toHaveBeenCalled();
  });
});
