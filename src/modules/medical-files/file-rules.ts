import { BadRequestException } from '@nestjs/common';

export const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

// signature = the first bytes every file of this type starts with
const ALLOWED_TYPES = [
  { mimeType: 'application/pdf', extension: '.pdf', signature: [0x25, 0x50, 0x44, 0x46, 0x2d] },
  { mimeType: 'image/jpeg', extension: '.jpg', signature: [0xff, 0xd8, 0xff] },
  { mimeType: 'image/png', extension: '.png', signature: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] },
];

// We read the content itself: the name and Content-Type sent by the client can be faked
export function detectFileType(buffer: Buffer) {
  const type = ALLOWED_TYPES.find((item) =>
    item.signature.every((byte, index) => buffer[index] === byte),
  );
  if (!type) throw new BadRequestException('Only PDF, JPG and PNG files are allowed');
  return type;
}
