import { signJwt, verifyJwt } from './jwt.js';
import { HttpError } from './httpError.js';

const MEDIA_TTL = '20m';

export function signMediaAccessToken({ userId, tenantId, workoutId, tokenVersion = 0 }) {
  return signJwt(
    {
      typ: 'media',
      sub: String(userId),
      tenantId: String(tenantId),
      workoutId: String(workoutId),
      v: Number(tokenVersion || 0),
    },
    { expiresIn: MEDIA_TTL },
  );
}

export function verifyMediaAccessToken(token) {
  return verifyJwt(token, (payload) => {
    if (payload?.typ !== 'media' || !payload.sub || !payload.tenantId || !payload.workoutId) {
      throw new HttpError(401, 'Unauthorized');
    }
    return payload;
  });
}
