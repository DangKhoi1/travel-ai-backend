import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { ChatDto } from './chat.dto';

describe('ChatDto', () => {
  it('accepts valid message and uuid sessionId', async () => {
    const dto = plainToInstance(ChatDto, {
      message: 'Gợi ý lịch trình Đà Nẵng 3 ngày',
      sessionId: '550e8400-e29b-41d4-a716-446655440000',
      topK: 3,
    });
    expect(await validate(dto)).toHaveLength(0);
  });

  it('rejects overly long message and non-uuid sessionId', async () => {
    const dto = plainToInstance(ChatDto, {
      message: 'a'.repeat(2001),
      sessionId: 'not-a-uuid',
    });
    const errors = await validate(dto);
    expect(errors.map((e) => e.property)).toEqual(
      expect.arrayContaining(['message', 'sessionId']),
    );
  });
});
